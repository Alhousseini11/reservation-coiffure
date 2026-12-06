#!/usr/bin/env bash
# ------------------------------------------------------------------
# Convertit vos photos en WebP optimisé pour le site.
#
# 1. Mettez vos photos d'origine (JPG, PNG…) dans :
#      photos-originales/henne/    photos-originales/ongles/
#      photos-originales/          (accueil, portrait…)
# 2. Lancez, depuis le dossier du projet :
#      bash outils/optimiser-images.sh
# 3. Les versions WebP sont créées dans images/ avec la même arborescence :
#      - photos de galerie (sous-dossiers) : max 1000 px, qualité 78,
#        + une version « -500 » pour les téléphones
#      - photos à la racine (accueil…)     : max 1600 px + une version
#        « -mobile » de 800 px pour les téléphones
#
# Les originaux ne sont jamais modifiés. Le dossier photos-originales/
# n'a pas besoin d'être mis en ligne.
# Nécessite ImageMagick (commande « convert »).
# ------------------------------------------------------------------
set -euo pipefail

cd "$(dirname "$0")/.."
SOURCE="photos-originales"
CIBLE="images"
TAILLE_GALERIE=1000
TAILLE_GRANDE=1600
TAILLE_MOBILE=800
QUALITE=78

if ! command -v convert >/dev/null; then
  echo "ImageMagick n'est pas installé : sudo apt install imagemagick" >&2
  exit 1
fi

if [ ! -d "$SOURCE" ]; then
  mkdir -p "$SOURCE/henne" "$SOURCE/ongles"
  echo "Dossier « $SOURCE » créé. Mettez-y vos photos puis relancez le script."
  exit 0
fi

compteur=0
while IFS= read -r -d '' fichier; do
  relatif="${fichier#"$SOURCE"/}"
  sortie="$CIBLE/${relatif%.*}.webp"
  # Nom de fichier propre : minuscules, espaces → tirets
  dossier=$(dirname "$sortie")
  nom=$(basename "$sortie" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')
  sortie="$dossier/$nom"

  if [ -f "$sortie" ] && [ "$sortie" -nt "$fichier" ]; then
    continue  # déjà à jour
  fi

  mkdir -p "$dossier"
  if [[ "$relatif" == */* ]]; then
    taille=$TAILLE_GALERIE   # photo dans un sous-dossier = galerie
    # + petite version « -500 » pour les téléphones (utilisée via srcset)
    convert "$fichier" -auto-orient -strip -resize "500x500>" \
      -quality "$QUALITE" "${sortie%.webp}-500.webp" 2>/dev/null
  else
    taille=$TAILLE_GRANDE    # photo à la racine = grande image (accueil…)
    convert "$fichier" -auto-orient -strip -resize "${TAILLE_MOBILE}x${TAILLE_MOBILE}>" \
      -quality "$QUALITE" "${sortie%.webp}-mobile.webp" 2>/dev/null
  fi
  convert "$fichier" -auto-orient -strip \
    -resize "${taille}x${taille}>" \
    -quality "$QUALITE" "$sortie" 2>/dev/null

  taille_avant=$(du -h "$fichier" | cut -f1)
  taille_apres=$(du -h "$sortie" | cut -f1)
  dimensions=$(identify -format "%wx%h" "$sortie" 2>/dev/null)
  echo "✓ $relatif ($taille_avant) → $sortie ($taille_apres, $dimensions)"
  compteur=$((compteur + 1))
done < <(find "$SOURCE" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' \) -print0)

echo "Terminé : $compteur image(s) convertie(s)."
