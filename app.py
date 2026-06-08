from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from datetime import datetime
import os

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///assets.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = 'geospatial-dashboard-secret-2025'

db = SQLAlchemy(app)

# ─── Models ───────────────────────────────────────────────────────────────────

class Asset(db.Model):
    __tablename__ = 'assets'

    id          = db.Column(db.Integer, primary_key=True)
    name        = db.Column(db.String(120), nullable=False)
    asset_type  = db.Column(db.String(60),  nullable=False)
    status      = db.Column(db.String(30),  nullable=False, default='Active')
    latitude    = db.Column(db.Float,       nullable=False)
    longitude   = db.Column(db.Float,       nullable=False)
    description = db.Column(db.Text,        nullable=True)
    created_at  = db.Column(db.DateTime,    default=datetime.utcnow)
    updated_at  = db.Column(db.DateTime,    default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id':          self.id,
            'name':        self.name,
            'asset_type':  self.asset_type,
            'status':      self.status,
            'latitude':    self.latitude,
            'longitude':   self.longitude,
            'description': self.description,
            'created_at':  self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else '',
            'updated_at':  self.updated_at.strftime('%Y-%m-%d %H:%M') if self.updated_at else '',
        }

# ─── Routes ───────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')

# GET all assets  |  POST new asset
@app.route('/api/assets', methods=['GET', 'POST'])
def assets():
    if request.method == 'GET':
        asset_type = request.args.get('type')
        status     = request.args.get('status')
        search     = request.args.get('search', '').strip()

        # Optimised query: filter at DB level
        query = Asset.query
        if asset_type and asset_type != 'All':
            query = query.filter(Asset.asset_type == asset_type)
        if status and status != 'All':
            query = query.filter(Asset.status == status)
        if search:
            query = query.filter(
                db.or_(
                    Asset.name.ilike(f'%{search}%'),
                    Asset.description.ilike(f'%{search}%')
                )
            )

        results = query.order_by(Asset.created_at.desc()).all()
        return jsonify({'assets': [a.to_dict() for a in results], 'count': len(results)})

    # POST
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    required = ['name', 'asset_type', 'status', 'latitude', 'longitude']
    for field in required:
        if field not in data:
            return jsonify({'error': f'Missing field: {field}'}), 400

    asset = Asset(
        name        = data['name'],
        asset_type  = data['asset_type'],
        status      = data['status'],
        latitude    = float(data['latitude']),
        longitude   = float(data['longitude']),
        description = data.get('description', ''),
    )
    db.session.add(asset)
    db.session.commit()
    return jsonify({'message': 'Asset created', 'asset': asset.to_dict()}), 201

# GET / PUT / DELETE single asset
@app.route('/api/assets/<int:asset_id>', methods=['GET', 'PUT', 'DELETE'])
def asset_detail(asset_id):
    asset = Asset.query.get_or_404(asset_id)

    if request.method == 'GET':
        return jsonify(asset.to_dict())

    if request.method == 'PUT':
        data = request.get_json()
        for field in ['name', 'asset_type', 'status', 'latitude', 'longitude', 'description']:
            if field in data:
                val = float(data[field]) if field in ('latitude', 'longitude') else data[field]
                setattr(asset, field, val)
        asset.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify({'message': 'Asset updated', 'asset': asset.to_dict()})

    # DELETE
    db.session.delete(asset)
    db.session.commit()
    return jsonify({'message': 'Asset deleted'})

# Location-based radius search (Haversine via SQL expression)
@app.route('/api/assets/nearby', methods=['GET'])
def nearby_assets():
    try:
        lat    = float(request.args.get('lat'))
        lng    = float(request.args.get('lng'))
        radius = float(request.args.get('radius', 5))   # km
    except (TypeError, ValueError):
        return jsonify({'error': 'Provide lat, lng and optional radius (km)'}), 400

    # Haversine approximation (accurate for small distances)
    haversine = text("""
        SELECT *, (
          6371 * acos(
            cos(radians(:lat)) * cos(radians(latitude)) *
            cos(radians(longitude) - radians(:lng)) +
            sin(radians(:lat)) * sin(radians(latitude))
          )
        ) AS distance_km
        FROM assets
        HAVING distance_km <= :radius
        ORDER BY distance_km
    """)
    rows = db.session.execute(haversine, {'lat': lat, 'lng': lng, 'radius': radius}).fetchall()
    result = []
    for row in rows:
        d = dict(row._mapping)
        d['distance_km'] = round(d['distance_km'], 2)
        result.append(d)
    return jsonify({'nearby_assets': result, 'count': len(result)})

# Dashboard statistics
@app.route('/api/stats', methods=['GET'])
def stats():
    total   = Asset.query.count()
    active  = Asset.query.filter_by(status='Active').count()
    inactive= Asset.query.filter_by(status='Inactive').count()
    maintenance = Asset.query.filter_by(status='Maintenance').count()

    type_counts = db.session.execute(
        text("SELECT asset_type, COUNT(*) as cnt FROM assets GROUP BY asset_type")
    ).fetchall()

    return jsonify({
        'total':       total,
        'active':      active,
        'inactive':    inactive,
        'maintenance': maintenance,
        'by_type':     [{'type': r[0], 'count': r[1]} for r in type_counts],
    })

# ─── Seed data ────────────────────────────────────────────────────────────────

def seed_data():
    if Asset.query.count() > 0:
        return
    samples = [
        Asset(name='Wind Turbine A1',   asset_type='Energy',        status='Active',      latitude=28.6139,  longitude=77.2090,  description='Main wind turbine - North sector'),
        Asset(name='Solar Panel Grid B',asset_type='Energy',        status='Active',      latitude=28.6200,  longitude=77.2200,  description='Solar array - 50kW capacity'),
        Asset(name='Water Pump Station',asset_type='Infrastructure', status='Maintenance', latitude=28.6050,  longitude=77.1950,  description='Primary water distribution pump'),
        Asset(name='CCTV Tower 3',      asset_type='Security',      status='Active',      latitude=28.6300,  longitude=77.2150,  description='Surveillance camera - high resolution'),
        Asset(name='Telecom Tower NR',  asset_type='Telecom',       status='Active',      latitude=28.6400,  longitude=77.2300,  description='5G relay station'),
        Asset(name='Substation Delta',  asset_type='Energy',        status='Inactive',    latitude=28.5980,  longitude=77.1850,  description='Electrical substation - offline'),
        Asset(name='Road Sensor K12',   asset_type='Transport',     status='Active',      latitude=28.6100,  longitude=77.2400,  description='Traffic monitoring sensor'),
        Asset(name='Weather Station 7', asset_type='Environment',   status='Active',      latitude=28.6250,  longitude=77.1800,  description='Atmospheric data collector'),
        Asset(name='Gas Pipeline Valve',asset_type='Infrastructure', status='Active',     latitude=28.6350,  longitude=77.2050,  description='Emergency shutoff valve - sector 4'),
        Asset(name='EV Charging Hub',   asset_type='Transport',     status='Active',      latitude=28.6180,  longitude=77.2350,  description='8-port EV charging station'),
        Asset(name='Flood Sensor F01',  asset_type='Environment',   status='Maintenance', latitude=28.6080,  longitude=77.2100,  description='Flood level monitoring device'),
        Asset(name='Bridge Monitor BR2',asset_type='Infrastructure', status='Active',     latitude=28.6450,  longitude=77.1900,  description='Structural health monitoring unit'),
    ]
    db.session.bulk_save_objects(samples)
    db.session.commit()
    print(f'✅  Seeded {len(samples)} sample assets.')

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        seed_data()
    app.run(debug=True, port=5000)