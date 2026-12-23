const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test723-full.cjs.gz')).toString();eval(b);
