#!/bin/bash

# Ajout du dépôt CrowdSec
curl -s https://install.crowdsec.net | sudo bash

# Installation de CrowdSec
apt install crowdsec crowdsec-nginx-bouncer -y

# Vérification que les logs Nginx sont bien détectés
sudo cscli collections list

# Clé bouncer (auto-configurée à l'installation)
sudo cscli bouncers add nginx-bouncer

# Vérification que tout tourne
systemctl status crowdsec
systemctl status crowdsec-nginx-bouncer

# Check des décisions CrowdSec
cscli decisions list