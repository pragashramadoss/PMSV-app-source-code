const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test875b-full.cjs.gz')).toString();eval(b);
