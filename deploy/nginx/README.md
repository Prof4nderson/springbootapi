# Nginx para sbapi.professor-anderson.com

A aplicação Springboot API Lab deve estar rodando localmente na VPS em `127.0.0.1:3033`. O Nginx recebe o tráfego público e faz o proxy para essa porta.

## 1. DNS

Crie um registro DNS do tipo `A`:

```text
Nome: sbapi
Tipo: A
Valor: IP_PUBLICO_DA_VPS
TTL: 300
```

Confirme a propagação:

```bash
dig +short sbapi.professor-anderson.com
```

## 2. Instalação do Nginx e Certbot

Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
sudo mkdir -p /var/www/certbot
```

## 3. Subir a aplicação

Na pasta do projeto:

```bash
docker compose up -d --build
curl -fsS http://127.0.0.1:3033/health
```

Se o Docker Compose não estiver instalado:

```bash
sudo apt install -y docker.io docker-compose-plugin
sudo systemctl enable --now docker
```

## 4. Instalar o arquivo do site

Copie `sbapi.professor-anderson.com.conf` para o Nginx:

```bash
sudo cp deploy/nginx/sbapi.professor-anderson.com.conf \
  /etc/nginx/sites-available/sbapi.professor-anderson.com
sudo ln -sfn \
  /etc/nginx/sites-available/sbapi.professor-anderson.com \
  /etc/nginx/sites-enabled/sbapi.professor-anderson.com
sudo nginx -t
sudo systemctl reload nginx
```

Teste o proxy HTTP:

```bash
curl -I http://sbapi.professor-anderson.com
```

## 5. Emitir o certificado HTTPS

Execute depois que o DNS estiver apontando para a VPS e a porta 80 estiver liberada:

```bash
sudo certbot --nginx \
  -d sbapi.professor-anderson.com \
  --redirect \
  --agree-tos \
  --no-eff-email \
  -m SEU_EMAIL
```

Verifique:

```bash
sudo nginx -t
sudo systemctl reload nginx
curl -I https://sbapi.professor-anderson.com
```

O Certbot configura a renovação automática. Simule a renovação:

```bash
sudo certbot renew --dry-run
```

## 6. Firewall

Se o UFW estiver ativo:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw delete allow 3033/tcp 2>/dev/null || true
sudo ufw status
```

A porta `3033` não precisa ficar pública; o acesso externo deve acontecer por `80/443` através do Nginx.

## 7. Diagnóstico

```bash
sudo systemctl status nginx --no-pager
sudo tail -f /var/log/nginx/sbapi.professor-anderson.com.error.log
sudo docker compose ps
sudo docker compose logs -f --tail=100 spring-flow-lab
ss -lntp | grep -E ':80|:443|:3033'
```

## Atualização da aplicação

```bash
git pull origin main
docker compose up -d --build
curl -fsS https://sbapi.professor-anderson.com/health
```
