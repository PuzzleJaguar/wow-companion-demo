# WoW Companion Static Demo

This repository contains the database-free showcase build of WoW Companion.
It is generated from the live application's Flask/Jinja templates with sample
character, guild, account, and Auction House data.

The published site contains no database credentials, environment files, Flask
server, or LAN configuration.

## Preview locally

```powershell
python -m http.server 8000
```

Open <http://localhost:8000>.

## GitHub Pages

In the GitHub repository settings, open **Pages** and choose **Deploy from a
branch**, then select the `main` branch and `/ (root)` directory.

The source application and static exporter live in the separate private/LAN
WoW Companion repository.
