const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test815-full.cjs.gz')).toString();eval(b);
