const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test788-full.cjs.gz')).toString();eval(b);
