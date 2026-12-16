import { Router } from 'express';
import Incident from '../models/Incident.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { findSimilar } from '../services/similarity.js';
const router = Router();
router.use(requireAuth);
const allowedStatus = ['Open','Investigating','Mitigated','Resolved'];
router.get('/', async (req,res) => { const { q='', status='', severity='', service='', recordType='', page='1', limit='12' } = req.query; const filter={}; if(status) filter.status=status; if(severity) filter.severity=severity; if(service) filter.service=service; if(['workspace','public'].includes(recordType)) filter.recordType=recordType; if(q.trim()) filter.$text={$search:q.trim()}; const pageNum=Math.max(1,parseInt(page)||1), size=Math.min(50,Math.max(1,parseInt(limit)||12)); const [items,total]=await Promise.all([Incident.find(filter).sort({openedAt:-1}).skip((pageNum-1)*size).limit(size).lean(),Incident.countDocuments(filter)]); res.json({items,total,page:pageNum,pages:Math.ceil(total/size)}); });
router.get('/metrics', async (_req, res) => {
  const workspace = { recordType: 'workspace' };
  const [open, critical, services, resolved] = await Promise.all([
    Incident.countDocuments({ ...workspace, status: { $ne: 'Resolved' } }),
    Incident.countDocuments({ ...workspace, status: { $ne: 'Resolved' }, severity: 'Critical' }),
    Incident.aggregate([{ $match: { ...workspace, status: { $ne: 'Resolved' } } }, { $group: { _id: '$service' } }]),
    Incident.find({ ...workspace, status: 'Resolved', resolvedAt: { $ne: null } }).select('openedAt resolvedAt').lean(),
  ]);
  const average = resolved.length ? resolved.reduce((sum, item) => sum + (new Date(item.resolvedAt) - new Date(item.openedAt)), 0) / resolved.length / 3600000 : 0;
  res.json({ open, critical, services: services.length, avgResolutionHours: Math.round(average * 10) / 10 });
});router.post('/', async (req,res) => { const {title,description,service,severity='Medium'}=req.body; if(!title?.trim()||title.trim().length<5) return res.status(400).json({error:'Title must be at least 5 characters.'}); if(!description?.trim()||description.trim().length<15) return res.status(400).json({error:'Description must be at least 15 characters.'}); if(!service?.trim()) return res.status(400).json({error:'Select a service.'}); const incident=await Incident.create({title:title.trim(),description:description.trim(),service:service.trim(),severity,reportedBy:req.user.name,timeline:[{kind:'created',message:'Incident reported',actor:req.user.name}]}); res.status(201).json({incident}); });
router.get('/:id/similar', async (req,res) => { const item=await Incident.findById(req.params.id); if(!item) return res.status(404).json({error:'Incident not found.'}); res.json({suggestions:await findSimilar(item)}); });
router.get('/:id', async (req,res) => { const incident=await Incident.findById(req.params.id).lean(); if(!incident) return res.status(404).json({error:'Incident not found.'}); res.json({incident}); });
router.patch('/:id', async (req,res) => { const incident=await Incident.findById(req.params.id); if(!incident) return res.status(404).json({error:'Incident not found.'}); if(incident.recordType==='public') return res.status(403).json({error:'Public reference records are read-only.'}); const {status,assignee,note,rootCause,fix}=req.body; const actor=req.user.name; if(status && !allowedStatus.includes(status)) return res.status(400).json({error:'Choose a valid status.'}); if(status==='Resolved' && (!(rootCause||incident.rootCause).trim()||!(fix||incident.fix).trim())) return res.status(400).json({error:'Add the root cause and fix before resolving.'}); if(status && status!==incident.status){incident.status=status; incident.timeline.push({kind:status==='Resolved'?'resolved':'status',message:`Status changed to ${status}`,actor}); if(status==='Resolved') incident.resolvedAt=new Date();} if(assignee!==undefined){incident.assignee=String(assignee).trim()||'Unassigned';incident.timeline.push({kind:'assigned',message:`Assigned to ${incident.assignee}`,actor});} if(rootCause!==undefined) incident.rootCause=String(rootCause).trim(); if(fix!==undefined) incident.fix=String(fix).trim(); if(note?.trim()) incident.timeline.push({kind:'note',message:String(note).trim(),actor}); await incident.save(); res.json({incident}); });
router.delete('/:id',requireAdmin,async(req,res)=>{const incident=await Incident.findById(req.params.id); if(!incident)return res.status(404).json({error:'Incident not found.'}); if(incident.recordType==='public')return res.status(403).json({error:'Public reference records cannot be deleted.'}); await incident.deleteOne();res.json({ok:true});});
export default router;
