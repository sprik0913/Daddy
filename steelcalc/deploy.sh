set -e
D=$(mktemp -d)
V=$(date -u +%y%m%d.%H%M%S)
cd /home/user/Daddy/steelcalc && cp -r manifest.webmanifest sw.js _headers img $D/
sed "s/__VER__/$V/" index.html > $D/index.html
[ -n "$1" ] && sed -i "s#</body>#<!-- $1 --></body>#" $D/index.html
printf '{"v":"%s"}\n' "$V" > $D/version.json
cd $D && rm -f $D.zip && zip -qr $D.zip .
curl -s -X POST https://api.netlify.com/api/v1/sites/3409842c-77a3-44d1-b0bb-827c394c46cd/deploys -H 'Content-Type: application/zip' --data-binary @$D.zip | python3 -c "import sys,json;print(json.load(sys.stdin).get('state'))"
echo "version $V"
