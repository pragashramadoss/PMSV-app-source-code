const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test884a-full.cjs.gz')).toString();eval(b);
