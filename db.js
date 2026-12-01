const Pool = require("pg").Pool;

const pool = new Pool({
    host:'postgres-service.db.svc.cluster.local',            
    user:'postgres' ,               
    password: process.env.DB_PASSWORD,  // need to change this for security reason 
    database:'profiles_db',
    port: 5432   
                
});




module.exports = pool;