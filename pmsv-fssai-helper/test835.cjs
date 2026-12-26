const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test835-full.cjs.gz')).toString();eval(b);
