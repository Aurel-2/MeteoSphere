# Météo Sphère

Météo Sphère est une application pour la visualisation et l'analyse de données météorologiques historiques et en temps réel de la France. 

Elle dispose d'une architecture avec un pipeline de données complet, une API backend, un frontend et une stack de monitoring.

---

## Vue d'ensemble

Le projet est structuré en cinq composants principaux :
- **Web** : une interface web basé sur Angular pour la visualisation interactive des données.
- **API** : un backend Spring Boot pour la gestion des données et la sécurité.
- **ETL** : des pipelines Python pour la collecte et le traitement des données.
- **ML** : un module d'apprentissage ML pour la prédiction de la température.
- **Infra** : une stack d'infrastructure comprenant PostgreSQL, le monitoring (Prometheus, Grafana, Loki) et des outils de gestion (pgAdmin).

---

## Stack technique

| Composant | Langage / Framework | Gestionnaire de Paquets | Bibliothèques Clés |
|-----------|----------------------|-----------------|---------------|
| **Frontend** | TypeScript / Angular 21 | npm | Chart.js, Leaflet, Angular Material |
| **Backend** | Java 21 / Spring Boot 3.5 | Maven | Spring Security, JPA, MapStruct, SpringDoc |
| **ETL** | Python 3.13 / FastAPI | uv / pip | Pandas, SQLAlchemy, Uvicorn |
| **ML** | Python 3.13 | uv / pip | LightGBM, Pandas, scikit-learn |
| **Base de données** | PostgreSQL 15 | - | - |
| **Observabilité** | Prometheus, Grafana, Loki, Promtail | - | - |

---

## Pré-requis

- **Docker** & **Docker Compose**
- (Optionnel pour le développement local)
  - Java 21 (JDK)
  - Node.js (v22+)
  - Python 3.13 (ETL) et 3.10 (ML)
  - Maven 3.9+

---

## Configuration et lancement

### 1. Configuration

```bash
# Cloner le dépôt
git clone <repo-url>
cd meteosphere

# Copier et configurer les variables d'environnement
cp .env-example .env
# Éditer .env avec vos identifiants/clés spécifiques (ex: POSTGRES_USER, JWT_SECRET, API_KEY)
```

### 2. Lancement avec Docker 

```bash
# Construire et démarrer tous les services
docker-compose up --build -d

# Vérifier le statut
docker-compose ps
```

### 3. Endpoints

- **Frontend** : [http://localhost:80](http://localhost:80)
- **API (Swagger UI)** : [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)
- **API ETL** : [http://localhost:9990/docs](http://localhost:9990/docs)
- **Grafana** : [http://localhost:3000](http://localhost:3000) (Défaut : admin/admin)
- **pgAdmin** : [http://localhost:9876](http://localhost:9876)
- **Prometheus** : [http://localhost:9090](http://localhost:9090)

---

## Structure du projet

```text
├── web/                  # Frontend TypeScript/Angular
├── api/                  # Backend Java/Spring Boot  
├── etl/                  # Pipelines ETL (Python)
├── ml/                   # Module d'apprentissage automatique (Python)
├── infra/                # Configurations d'infrastructure
│   ├── postgresql/       # Scripts d'initialisation DB
│   ├── prometheus/       # Config Monitoring
│   ├── grafana/          # Tableaux de bord & Provisioning
│   └── server/           # Scripts système et CRON
├── docker-compose.yml    # Orchestration des conteneurs
├── CONTRIBUTING.md       # Workflow Git et standards
└── .env-example          # Modèle de variables d'environnement
```

---

## Scripts

### Backend (API)
Situé dans `/api` :
- `./mvnw spring-boot:run` : exécuter localement
- `./mvnw clean package` : construire le JAR
- `./mvnw test` : exécuter les tests unitaires et d'intégration

### Frontend (Web)
Situé dans `/web` :
- `npm start` : exécuter le serveur de développement
- `npm run build` : construire pour la production
- `npm run test` : axécuter les tests Angular

### ETL & Pipelines
Le composant ETL gère l'ingestion des données (températures, précipitations, etc.) via plusieurs pipelines (stations, mensuel, temps réel).
Une `API_KEY` est requise dans votre fichier `.env`.

Les pipelines peuvent être lancés soit via l'API (FastAPI) sur le port 9990 soit manuellement via le script orchestrateur.
Il est également possible de les lancer en boucle en précisant un intervalle (ex: `--interval 360` pour toutes les 6min).

```bash
# Exécuter l'orchestrateur à l'intérieur du conteneur
docker-compose exec etl python pipelines/orchestrator.py --pipeline all
docker-compose exec etl python pipelines/orchestrator.py --pipeline station
docker-compose exec etl python pipelines/orchestrator.py --pipeline monthly
docker-compose exec etl python pipelines/orchestrator.py --pipeline realtime
docker-compose exec etl python pipelines/orchestrator.py --pipeline realtime --interval 360
```

### Module ML (Prédiction)
Situé dans `/ml` :
Module pour entraîner un modèle LightGBM et produire une prédiction quotidienne :
- `python scripts/training.py` : entraîne le modèle et sauvegarde l'artefact.
- `python scripts/deploy.py` : produit la prédiction et l'insère en base (lancé par cron `infra/server/meteo-prediction.cron`).

---

## Variables d'Environnement

Variables clés dans `.env` :
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` : identifiants de la base de données.
- `JWT_SECRET`, `JWT_EXPIRATION` : paramètres d'authentification.
- `API_KEY` : requise pour la récupération des stations météo dans l'ETL.
- `PGADMIN_EMAIL`, `PGADMIN_PASSWORD` : accès à pgAdmin.

---

## Base de données et monitoring

### Accès PostgreSQL
```bash
docker-compose exec postgres psql -U admin -d meteo-sphere
```

### Commandes SQL utiles
- `\dt` : Lister les tables
- `SELECT COUNT(*) FROM observation_monthly;` : vérifier les données historiques mensuelles
- `SELECT COUNT(*) FROM observation_realtime;` : vérifier les données ingérées en temps réel
- `SELECT refresh_observation_daily();` : agrège le temps réel (J-1) et met à jour `observation_daily`

Un script d'initialisation dédié est ajouté dans `infra/postgresql/05_refresh_observation_daily.sql`.

### Observabilité
- **Prometheus** : récupère les métriques de l'API et de la base de données.
- **Loki & Promtail** : collecte les logs du service ETL (stockés dans `./etl/logs`).
- **Grafana** : visualise les métriques et les logs de l'ETL.

---

## Tests

- **Backend** : JUnit 5, Mockito.

