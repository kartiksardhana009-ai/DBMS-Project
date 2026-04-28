// ============================================================
//  backend/seed.js  —  Database Seeder
//  Generates real bcrypt hashes and inserts all sample data.
//  Run ONCE after schema.sql: node seed.js
// ============================================================

require('dotenv').config();
const mysql  = require('mysql2/promise');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

const dbConfig = {
  host:     process.env.DB_HOST || 'localhost',
  port:     parseInt(process.env.DB_PORT || '3306'),
  user:     process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'railway_db',
  multipleStatements: true,
};

// ── Users to seed ─────────────────────────────────────────────
const USERS = [
  { username:'admin01', f:'Raj',   l:'Kumar',  city:'New Delhi', state:'Delhi',       pin:'110001', pwd:'Admin@1234', role:'admin' },
  { username:'rahul99', f:'Rahul', l:'Sharma', city:'Mumbai',    state:'Maharashtra', pin:'400001', pwd:'Pass@1234',  role:'user'  },
  { username:'priya22', f:'Priya', l:'Patel',  city:'Ahmedabad', state:'Gujarat',     pin:'380001', pwd:'Pass@1234',  role:'user'  },
  { username:'amit55',  f:'Amit',  l:'Singh',  city:'Jaipur',    state:'Rajasthan',   pin:'302001', pwd:'Pass@1234',  role:'user'  },
];

async function seed() {
  console.log('\n🌱  Bharatiya Rail Seva — Database Seeder\n');
  let conn;
  try {
    conn = await mysql.createConnection(dbConfig);
    console.log('✅  Connected to MySQL\n');

    // ── 1. ROUTES ─────────────────────────────────────────────
    console.log('📍  Seeding ROUTES…');
    const routes = [
      [1,'New Delhi'],[2,'Agra'],[3,'Jhansi'],[4,'Bhopal'],[5,'Nagpur'],
      [6,'Mumbai CST'],[7,'Pune'],[8,'Ahmedabad'],[9,'Surat'],[10,'Vadodara'],
      [11,'Jaipur'],[12,'Jodhpur'],[13,'Lucknow'],[14,'Varanasi'],[15,'Patna'],
      [16,'Kolkata'],[17,'Chennai Central'],[18,'Hyderabad'],[19,'Bengaluru'],[20,'Kochi'],
    ];
    for (const [no, name] of routes) {
      await conn.execute(
        'INSERT IGNORE INTO ROUTE (Stop_no, Stop_name) VALUES (?,?)', [no, name]
      );
    }
    console.log(`   → ${routes.length} stops inserted.\n`);

    // ── 2. TRAINS ─────────────────────────────────────────────
    console.log('🚂  Seeding TRAINS…');
    const trains = [
      [12301,'Rajdhani Express',         'New Delhi','Kolkata',         '22:30','06:00',1454,350,1],
      [12951,'Mumbai Rajdhani',           'New Delhi','Mumbai CST',      '16:00','08:35',1384,400,1],
      [12002,'Shatabdi Express',          'New Delhi','Bhopal',          '06:00','14:00',706, 600,1],
      [12431,'Thiruvananthapuram Rajdhani','New Delhi','Kochi',          '11:00','05:00',3180,250,1],
      [12721,'Dakshin Express',           'New Delhi','Hyderabad',       '22:00','20:50',1857,420,1],
      [11301,'Mumbai-Chennai Express',    'Mumbai CST','Chennai Central','11:30','08:00',1279,480,6],
      [12628,'Karnataka Express',         'New Delhi','Bengaluru',       '21:30','20:35',2444,390,1],
      [12259,'Sealdah Duronto',           'New Delhi','Kolkata',         '08:45','02:15',1454,300,1],
      [22691,'Rajdhani (Bangalore)',      'New Delhi','Bengaluru',       '20:00','19:30',2444,350,1],
      [12650,'Karnataka Sampark Kranti', 'New Delhi','Bengaluru',        '21:00','21:45',2444,510,1],
    ];
    for (const [no,name,src,dst,arr,dep,dist,seats,stop] of trains) {
      await conn.execute(
        `INSERT IGNORE INTO TRAIN
         (Train_no,Train_name,Source,Destination,Arr_time,Dep_time,Distance,Seat_available,Stop_no)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [no,name,src,dst,arr,dep,dist,seats,stop]
      );
    }
    console.log(`   → ${trains.length} trains inserted.\n`);

    // ── 3. CLASSES ────────────────────────────────────────────
    console.log('🎟️   Seeding CLASSES…');
    const classes = [
      [12301,'1A',3500],[12301,'2A',2100],[12301,'3A',1450],[12301,'SL',550],
      [12951,'1A',4200],[12951,'2A',2500],[12951,'3A',1700],[12951,'SL',620],
      [12002,'CC',1200],[12002,'EC',2200],
      [12431,'1A',5200],[12431,'2A',3100],[12431,'3A',2050],
      [12721,'1A',3800],[12721,'2A',2200],[12721,'3A',1500],[12721,'SL',580],
      [11301,'2A',1800],[11301,'3A',1100],[11301,'SL',420],
      [12628,'1A',4000],[12628,'2A',2400],[12628,'3A',1600],[12628,'SL',600],
      [12259,'2A',2300],[12259,'3A',1550],
      [22691,'1A',4100],[22691,'2A',2450],[22691,'3A',1650],
      [12650,'2A',2350],[12650,'3A',1580],[12650,'SL',590],
    ];
    for (const [train_no, class_type, fare] of classes) {
      await conn.execute(
        'INSERT IGNORE INTO CLASS (Train_no,Class_type,Fare) VALUES (?,?,?)',
        [train_no, class_type, fare]
      );
    }
    console.log(`   → ${classes.length} class entries inserted.\n`);

    // ── 4. USERS (with real bcrypt hashes) ────────────────────
    console.log('👤  Seeding USERS (hashing passwords — please wait)…');
    for (const u of USERS) {
      const hash = await bcrypt.hash(u.pwd, SALT_ROUNDS);
      await conn.execute(
        `INSERT IGNORE INTO USER
         (Username,F_Name,L_Name,City,State,PinCode,Password,Role)
         VALUES (?,?,?,?,?,?,?,?)`,
        [u.username, u.f, u.l, u.city, u.state, u.pin, hash, u.role]
      );
      console.log(`   → ${u.username} (${u.role}) — hash generated ✅`);
    }
    console.log('');

    // ── 5. USER MOBILES ───────────────────────────────────────
    console.log('📱  Seeding USER_MOBILE…');
    const mobiles = [
      ['admin01','9000000001'],
      ['rahul99','9876543210'],['rahul99','9123456780'],
      ['priya22','8765432109'],
      ['amit55', '7654321098'],['amit55','9988776655'],
    ];
    for (const [uname, mobile] of mobiles) {
      await conn.execute(
        'INSERT IGNORE INTO USER_MOBILE (Username,Mobile_no) VALUES (?,?)',
        [uname, mobile]
      );
    }
    console.log(`   → ${mobiles.length} mobile entries inserted.\n`);

    // ── 6. SAMPLE TICKETS ─────────────────────────────────────
    console.log('🎫  Seeding TICKETS…');
    const tickets = [
      ['PNR2024001','111122223333','Rahul Sharma', 'A1-32','2A','2024-11-01 10:00:00','2024-11-15','rahul99',12301,'Confirmed'],
      ['PNR2024002','444455556666','Priya Patel',  'B2-14','3A','2024-11-02 11:00:00','2024-11-20','priya22',12951,'Confirmed'],
      ['PNR2024003','777788889999','Amit Singh',   'C3-08','SL','2024-11-03 09:00:00','2024-11-25','amit55', 12628,'Cancelled'],
    ];
    for (const [pnr,pid,pname,seat,cls,dt,jd,uname,train,status] of tickets) {
      await conn.execute(
        `INSERT IGNORE INTO TICKET
         (PNR_No,Passenger_id,Passenger_name,Seat_no,Class_type,Date_time,Journey_date,Username,Train_no,Status)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [pnr,pid,pname,seat,cls,dt,jd,uname,train,status]
      );
    }
    console.log(`   → ${tickets.length} tickets inserted.\n`);

    // ── 7. SAMPLE PAYMENTS ────────────────────────────────────
    console.log('💳  Seeding PAYMENTS…');
    const payments = [
      ['TXN20241101',2100,'SBI Bank', '0000000012345678','PNR2024001','2024-11-01 10:05:00','Success'],
      ['TXN20241102',1700,'HDFC Bank','0000000087654321','PNR2024002','2024-11-02 11:08:00','Success'],
    ];
    for (const [txn,amt,bank,card,pnr,pt,status] of payments) {
      await conn.execute(
        `INSERT IGNORE INTO PAYMENT
         (Transaction_ID,Amount,Bank,Card_no,PNR_No,Payment_time,Status)
         VALUES (?,?,?,?,?,?,?)`,
        [txn,amt,bank,card,pnr,pt,status]
      );
    }
    console.log(`   → ${payments.length} payments inserted.\n`);

    console.log('══════════════════════════════════════════════');
    console.log('🎉  Seeding complete!\n');
    console.log('🔑  Login credentials:');
    console.log('    admin01  /  Admin@1234  (Admin)');
    console.log('    rahul99  /  Pass@1234   (User)');
    console.log('    priya22  /  Pass@1234   (User)');
    console.log('    amit55   /  Pass@1234   (User)');
    console.log('══════════════════════════════════════════════\n');

  } catch (err) {
    console.error('\n❌  Seeding failed:', err.message);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

seed();
