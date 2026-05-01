# Météo Sphère - ETL

Ce module Python constitue le moteur de données de Météo Sphère. 
Il assure la collecte, la transformation et l'intégration des données historiques météorologiques dans la base de données PostgreSQL. 

Le service expose une interface de contrôle via FastAPI et propose un orchestrateur en ligne de commande pour les opérations manuelles ou planifiées.

> **Note importante** : Le module ETL est interdépendant des autres services. 
> Il nécessite notamment une instance PostgreSQL active et correctement initialisée (voir `infra/postgresql`) pour le stockage définitif des données.

---

## Dépendances et environnement

Le bon fonctionnement de l'ETL repose sur trois piliers de conception.

La base de données PostgreSQL constitue la destination finale de toutes les données traitées dont l'intégrité est assurée par une initialisation préalable. 

L'extraction des métadonnées des stations dépend d'une clé d'API valide fournie par Météo France. 

Le service exporte ses journaux d'exécution vers Loki via Promtail pour permettre un suivi précis des opérations.

---

## Détails des pipelines

L'ETL orchestre trois pipelines principaux qui répondent à des besoins spécifiques de données. 

Chaque pipeline suit un cycle d'Extraction, Transformation et Chargement (ETL).

### 1. Pipeline des stations (Station)
Le pipeline des stations définit le référentiel géographique du projet. 

L'étape d'extraction interroge l'API de Météo France pour obtenir la liste exhaustive des stations, leurs coordonnées et leurs périodes d'activité. 

La transformation assure la normalisation géographique notamment pour Mayotte et harmonise les alias.

Le chargement persiste ces données dans la table des stations.

### 2. Pipeline des observations mensuelles (Monthly)
Ce pipeline est dédié aux analyses historiques à long terme. 

L'extraction récupère les archives consolidées au format CSV.

La transformation traite plus de 30 variables météorologiques incluant les températures et les précipitations.

Elle assure la conversion des types, la gestion des valeurs manquantes et le reformatage temporel.

Le chargement s'effectue en masse dans la table `observation_monthly`.

### 3. Pipeline des observations quotidiennes (Daily)
Le pipeline quotidien fournit une précision temporelle fine pour les analyses récentes. 

L'extraction télécharge les données quotidiennes les plus récentes. 

La transformation nettoie les indicateurs clés comme le vent ou la pluie et calcule des indicateurs booléens pour les phénomènes météo. 

Le chargement intègre ces informations dans la table `observation_daily` via un mécanisme d'upsert pour éviter les doublons.

---

## Configuration

Le lancement du service s'effectue via les variables d'environnement définies dans le fichier `.env`. 

La variable `API_KEY` contient la clé d'authentification pour Météo France.

`POSTGRES_USER`, `POSTGRES_PASSWORD` et `POSTGRES_DB` définissent les paramètres de connexion au stockage persistant.

---

## Utilisation

### Interface API (Recommandée)

Une interface Swagger complète est disponible sur le port 9990 à l'adresse `http://localhost:9990/docs`. 

Elle permet de déclencher individuellement ou globalement les pipelines via des appels HTTP POST.


### Orchestrateur CLI

Pour les besoins de maintenance ou de développement, l'orchestrateur peut être lancé directement en ligne de commande. 

Exemple pour lancer la synchronisation des stations :
```bash
python pipelines/orchestrator.py --pipeline station
```

Exemple pour effectuer une synchronisation complète :
```bash
python pipelines/orchestrator.py --pipeline all
```

---

## Organisation du code source

La structure du module reflète sa logique de traitement par étapes (Extraction, Transformation, Chargement).

```text
├── api/                # Endpoints FastAPI pour le lancement des pipelines
│   ├── routes/         # Définition des routes API
│   └── runner/         # Logique d'exécution asynchrone
├── config/             # Paramètres de connexion et chemins
├── data/               # Stockage local temporaire (CSV, Parquet)
│   ├── raw/            # Données brutes téléchargées
│   ├── staging/        # Données en cours de traitement
│   └── clean/          # Données finales prêtes pour le chargement
├── logs/               # Journaux d'exécution pour le monitoring
├── pipelines/          # Cœur de la logique métier
│   ├── extractors/     # Scripts de collecte (Météo France)
│   ├── transformers/   # Nettoyage et enrichissement (Pandas)
│   ├── loaders/        # Insertion en base de données (SQLAlchemy)
│   └── orchestrator.py # Point d'entrée principal
├── Dockerfile          # Configuration du conteneur
└── pyproject.toml      # Dépendances Python
```
