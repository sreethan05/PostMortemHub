import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Incident from '../models/Incident.js';
dotenv.config();
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env first.');
await mongoose.connect(process.env.MONGODB_URI);
const now=Date.now();
const samples=[
 {title:'Elevated API Gateway latency',description:'p95 latency increased above 2 seconds after a traffic spike. Checkout requests are timing out for a subset of users.',service:'API Gateway',severity:'High',status:'Investigating',assignee:'Maya Chen',reportedBy:'Maya Chen',openedAt:new Date(now-1000*60*42),timeline:[{kind:'created',message:'Incident reported',actor:'Maya Chen'},{kind:'status',message:'Status changed to Investigating',actor:'Maya Chen'}]},
 {title:'Billing database connection pool exhausted',description:'Payment workers cannot acquire database connections and retries are backing up. Connection timeout errors increased across billing.',service:'Billing Engine',severity:'Critical',status:'Open',assignee:'Unassigned',reportedBy:'Arjun Rao',openedAt:new Date(now-1000*60*13),timeline:[{kind:'created',message:'Incident reported',actor:'Arjun Rao'}]},
 {title:'Scheduled jobs delayed in queue',description:'Background jobs are processing slowly after worker capacity was reduced during maintenance.',service:'Job Scheduler',severity:'Medium',status:'Mitigated',assignee:'Leo Park',reportedBy:'Leo Park',openedAt:new Date(now-1000*60*60*5),timeline:[{kind:'created',message:'Incident reported',actor:'Leo Park'},{kind:'status',message:'Status changed to Mitigated',actor:'Leo Park'}]},
 {title:'Database connection timeout after deploy',description:'A connection pool configuration change caused timeouts for read queries. Billing and API calls saw elevated database connection errors.',service:'Billing Engine',severity:'High',status:'Resolved',assignee:'Maya Chen',reportedBy:'Arjun Rao',rootCause:'Pool size was capped below the normal peak connection demand.',fix:'Raised the pool limit and added a saturation alert; verified p95 query latency returned to baseline.',openedAt:new Date(now-1000*60*60*30),resolvedAt:new Date(now-1000*60*60*28),timeline:[{kind:'created',message:'Incident reported',actor:'Arjun Rao'},{kind:'status',message:'Status changed to Investigating',actor:'Maya Chen'},{kind:'note',message:'Pool limit did not match peak worker concurrency.',actor:'Maya Chen'},{kind:'resolved',message:'Status changed to Resolved',actor:'Maya Chen'}]}
];
for(const [email,name,role,password] of [['engineer@postmortem.local','Maya Chen','engineer','Engineer123!'],['admin@postmortem.local','Alex Morgan','admin','Admin123!']]) await User.findOneAndUpdate({email},{name,email,role,passwordHash:await bcrypt.hash(password,12)},{upsert:true,returnDocument:'after',setDefaultsOnInsert:true});
for(const data of samples) await Incident.findOneAndUpdate({title:data.title},data,{upsert:true,returnDocument:'after',setDefaultsOnInsert:true});
console.log('Seeded 2 demo users and 4 sample incidents.'); await mongoose.disconnect();

