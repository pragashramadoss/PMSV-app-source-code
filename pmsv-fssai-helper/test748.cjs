const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test748-full.cjs.gz')).toString();eval(b);
