const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test860d-full.cjs.gz')).toString();eval(b);
