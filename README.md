🌍 GeoAsset Dashboard

A modern geospatial asset management platform built with Flask, Leaflet.js, OpenStreetMap, and SQLAlchemy for visualizing, managing, and analyzing geo-tagged infrastructure assets through an interactive dashboard.
📌 Overview

GeoAsset Dashboard enables organizations to manage and monitor geographically distributed assets through an intuitive web interface.

The application provides:

Interactive geospatial visualization
Asset lifecycle management (CRUD)
Location-based proximity search
Asset filtering and analytics
Real-time dashboard statistics
Responsive and modern UI
🚀 Features
🗺️ Interactive Asset Mapping
Visualize geo-tagged assets on an interactive map
Powered by Leaflet.js and OpenStreetMap
Street and Satellite map layers
📍 Asset Management
Create, update, view, and delete assets
Store asset details including:
Name
Type
Status
Coordinates
Description
🔍 Advanced Search & Filtering
Search assets by name or description
Filter by:
Asset Type
Operational Status
Dynamic asset list updates
📊 Dashboard Analytics
Total Assets
Active Assets
Assets Under Maintenance
Inactive Assets
Asset Type Distribution
🎯 Proximity Search
Radius-based asset search
Haversine distance calculations
Visual search radius display
📱 Responsive Interface
Mobile-friendly design
Collapsible sidebar
Modern dark-themed UI
🛠️ Technology Stack
Backend
Python
Flask
Flask-SQLAlchemy
SQLite
SQLAlchemy ORM
Frontend
HTML5
CSS3
JavaScript (ES6)
Mapping & GIS
Leaflet.js
OpenStreetMap
Esri Satellite Imagery
Database
SQLite
🏗️ System Architecture
┌──────────────────────┐
│     Frontend UI      │
│ HTML • CSS • JS      │
└──────────┬───────────┘
           │ REST APIs
           ▼
┌──────────────────────┐
│     Flask Server     │
│      app.py          │
└──────────┬───────────┘
           │ ORM
           ▼
┌──────────────────────┐
│   SQLAlchemy ORM     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│     SQLite DB        │
│     assets.db        │
└──────────────────────┘
📂 Project Structure
GeoAsset-Dashboard/
│
├── app.py
│
├── templates/
│   └── index.html
│
├── static/
│   ├── css/
│   │   └── style.css
│   │
│   └── js/
│       └── app.js
│
├── assets.db
│
└── README.md
⚙️ Installation
1. Clone Repository
git clone https://github.com/yourusername/GeoAsset-Dashboard.git
cd GeoAsset-Dashboard
2. Create Virtual Environment
python3 -m venv venv
3. Activate Environment

macOS/Linux

source venv/bin/activate

Windows

venv\Scripts\activate
4. Install Dependencies
pip install flask flask-sqlalchemy
5. Run Application
python3 app.py

Application will start on:

http://127.0.0.1:5000
📡 REST API Endpoints
Get All Assets
GET /api/assets
Create Asset
POST /api/assets
Get Asset
GET /api/assets/{id}
Update Asset
PUT /api/assets/{id}
Delete Asset
DELETE /api/assets/{id}
Nearby Asset Search
GET /api/assets/nearby?lat=28.6139&lng=77.2090&radius=5
Dashboard Statistics
GET /api/stats
📊 Sample Asset Categories
Category	Description
⚡ Energy	Wind Turbines, Solar Panels, Substations
🏗 Infrastructure	Water Stations, Pipelines, Bridges
🛡 Security	CCTV Towers, Surveillance Assets
📡 Telecom	Communication Towers
🚗 Transport	EV Hubs, Traffic Sensors
🌱 Environment	Weather & Flood Monitoring Stations
🎯 Key Functionalities
Asset Visualization
Interactive markers
Custom asset icons
Dynamic popups
Status indicators
Spatial Analysis
Radius search
Coordinate tracking
Proximity filtering
Asset Monitoring
Operational status tracking
Asset categorization
Dashboard metrics
Data Management
Full CRUD support
Database persistence
Search and filtering
📈 Resume Highlights
Developed a GIS-based asset management platform using Flask, Leaflet.js, and OpenStreetMap.
Designed RESTful APIs for asset lifecycle management and geospatial data retrieval.
Implemented radius-based spatial search using Haversine distance calculations.
Built an interactive dashboard with analytics, filtering, and real-time asset visualization.
Integrated SQLAlchemy ORM for efficient database operations and asset management workflows.
🔮 Future Enhancements
PostgreSQL + PostGIS integration
User authentication & role management
Real-time asset updates using WebSockets
Geofencing alerts
Heatmaps and clustering
Asset history tracking
Export reports (CSV/PDF)
Cloud deployment (AWS/Azure)
👨‍💻 Author

Vaibhav Singh

B.Tech Computer Science Engineering (Full Stack AI)
University of Petroleum and Energy Studies (UPES)

⭐ Support

If you found this project useful, consider giving it a ⭐ on GitHub.

git add .
git commit -m "Initial commit - GeoAsset Dashboard"
git push origin main

Built with Flask, Leaflet.js, OpenStreetMap, and SQLAlchemy. 🌍
