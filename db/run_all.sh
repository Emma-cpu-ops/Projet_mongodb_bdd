#!/bin/bash
# Lance toute la chaîne : schéma + index, peuplement, vérification.
# Usage :  ./run_all.sh            (MongoDB local, port 27017)
#          ./run_all.sh "mongodb://utilisateur:mdp@hote:27017"
URI="${1:-mongodb://127.0.0.1:27017}"
cd "$(dirname "$0")"
for f in 01_schema_indexes.js 02_seed.js 06_verification.js; do
  echo "=========== $f"
  mongosh "$URI" --quiet --file "$f" || exit 1
done
echo; echo "Base prête. Pour les démonstrations : 03_crud_services.js, 04_aggregations.js, 05_index_performance.js"
