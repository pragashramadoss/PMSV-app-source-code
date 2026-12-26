const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test852-full.cjs.gz')).toString();eval(b);
