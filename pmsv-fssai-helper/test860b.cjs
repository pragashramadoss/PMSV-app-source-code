const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test860b-full.cjs.gz')).toString();eval(b);
