#!/bin/bash

# Ce script configure le pare-fun du serveur pour autoriser seulement  les connexions SSH et HTTP.
# Ces lignes permetttent d'activer le forwarding
echo 1 > /proc/sys/net/ipv4/ip_forward
echo "net.ipv4.ip_forward=1" >> /etc/sysctl.conf
sysctl -p

# Reset les règles
# iptables -F
# iptables -X

# On drop toutes les règles déjà existantes
iptables -P INPUT DROP
iptables -P FORWARD ACCEPT
iptables -P OUTPUT ACCEPT

# Permission au serveur de recevoir les réponses à ses propres requêtes
iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT

# Autorisation de la boucle interne
iptables -A INPUT -i lo -j ACCEPT

# On garde SSH d'activer pour l'administration à distance
iptables -A INPUT -p tcp --dport 22 -j ACCEPT

# Exposition du serveur web
iptables -A INPUT -p tcp -m multiport --dports 80,443 -j ACCEPT

# Au cas où on garde le DNS
iptables -A OUTPUT -p udp --dport 53 -j ACCEPT

# Blocage des paquets non valides et on autorise la journalisation
iptables -A INPUT -m conntrack --ctstate INVALID -j DROP
iptables -A INPUT -j LOG --log-prefix "Iptables drop : " --log-level 4

# Autorisation de ping du serveur masi avec un anti flood
iptables -A INPUT -p icmp -m icmp --icmp-type echo-request -m limit --limit 1/s -j ACCEPT

# Compatibilité Docker
iptables -A FORWARD -j ACCEPT

