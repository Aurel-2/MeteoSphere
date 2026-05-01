# ML

Module simple pour entraîner un modèle LightGBM de température moyenne J+1 et produire une prédiction quotidienne.

## Fichiers utiles

- `scripts/training.py` : charge les données historiques, construit les variables de retard, entraîne le modèle et sauvegarde l'artifact local.
- `scripts/prediction.py` : recharge l'artifact local, reconstruit les features sur les données de la veille et écrit la prédiction du lendemain dans la base.
- `scripts/deploy.py` : point d'entrée minimal pour lancer la prédiction quotidienne.

## Lancer le module

Depuis le dossier `ml` :

```bash
python scripts/training.py
python scripts/deploy.py
```

Pour tester manuellement une autre date :

```bash
python scripts/prediction.py --run-date 2026-04-09
```

## Automatisation quotidienne

Le script est prévu pour être lancé une fois par jour avec un cron, par exemple à 3h du matin.

Exemple de cron à installer dans `/etc/cron.d/meteo-prediction` :

```cron
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/bin
0 3 * * * root cd /opt/MeteoSphere && docker compose run --rm ml python scripts/deploy.py >> /opt/MeteoSphere/ml/logs/prediction-cron.log 2>&1
```

L'exécution utilise par défaut les données de la veille pour écrire la prédiction du lendemain.
