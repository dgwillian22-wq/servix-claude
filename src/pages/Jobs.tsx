import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import type { Job } from '../types';
import { CATEGORIES } from '../types';
import { Briefcase, Plus, X, MapPin, Clock, Building } from 'lucide-react';

const DEMO_JOBS: Job[] = [
  { id: 'j1', company_id: 'c1', title: 'Eletricista Residencial', description: 'Buscamos eletricista com experiência em instalações residenciais. CLT com benefícios completos. Horário de segunda a sexta.', location: 'São Paulo, SP', salary: 'R$ 3.500 – 5.000', type: 'CLT', category: 'Eletricista', is_active: true, created_at: new Date(Date.now() - 86400000).toISOString(), company: { name: 'Construtora Alpha', avatar: '', user_type: 'company' } as any, applications_count: 12 },
  { id: 'j2', company_id: 'c2', title: 'Faxineira para Empresa', description: 'Empresa de médio porte busca profissional de limpeza para escritório. Contrato PJ. Horário flexível, manhã ou tarde.', location: 'Santo André, SP', salary: 'R$ 1.800', type: 'PJ', category: 'Faxina', is_active: true, created_at: new Date(Date.now() - 172800000).toISOString(), company: { name: 'Tech Solutions', avatar: '', user_type: 'company' } as any, applications_count: 7 },
  { id: 'j3', company_id: 'c3', title: 'Personal Trainer', description: 'Academia moderna busca personal trainer para aulas individuais e em grupo. Freelance por hora, horário a combinar.', location: 'Campinas, SP', salary: 'R$ 80 – 150/hora', type: 'Freelance', category: 'Personal Trainer', is_active: true, created_at: new Date(Date.now() - 259200000).toISOString(), company: { name: 'Fit Space', avatar: '', user_type: 'company' } as any, applications_count: 24 },
];

export default function Jobs() {
  const { currentUser } = useStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const isCompany = currentUser?.user_type === 'company';

  useEffect(() => { loadJobs(); }, []);

  async function loadJobs() {
    setLoading(true);
    if (!isConfigured || !currentUser) {
      setJobs(DEMO_JOBS);
      setLoading(false);
      return;
    }
    const { data } = await supabase.from('jobs')
      .select('*, company:company_id(name,avatar,user_type)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    setJobs(data as Job[] || []);
    setLoading(false);
  }

  async function handleApply(job: Job) {
    if (!currentUser || applied.has(job.id)) return;
    if (isConfigured) {
      await supabase.from('job_applications').upsert({
        job_id: job.id, candidate_id: currentUser.id, status: 'pending',
      });
    }
    setApplied(s => new Set([...s, job.id]));
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: 0 }}>💼 Vagas</h2>
        {isCompany && (
          <button className="btn-grad" onClick={() => setShowCreate(true)} style={{ padding: '8px 16px', borderRadius: 12, fontSize: 14 }}>
            <Plus size={16} /> Publicar vaga
          </button>
        )}
      </div>

      <div className="scroll-content" style={{ padding: '0 20px' }}>
        {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 100 }}>
          {jobs.map((job, i) => (
            <JobCard key={job.id} job={job} index={i}
              applied={applied.has(job.id)}
              onApply={() => handleApply(job)}
              isCompany={isCompany}
            />
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showCreate && (
          <CreateJobModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); loadJobs(); }} />
        )}
      </AnimatePresence>
    </div>
  );
}

function JobCard({ job, index, applied, onApply, isCompany }: { job: Job; index: number; applied: boolean; onApply: () => void; isCompany: boolean }) {
  const typeColor: Record<string, string> = { CLT: '#22c55e', PJ: '#3b82f6', Freelance: '#8b5cf6', Estágio: '#f59e0b' };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="card" style={{ padding: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
            <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700,
              background: `${typeColor[job.type]}20`, color: typeColor[job.type] }}>
              {job.type}
            </span>
            <span className="badge">{CATEGORIES.find(c => c.label === job.category)?.emoji || '💼'} {job.category}</span>
          </div>
          <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>{job.title}</h3>
        </div>
        {job.company?.avatar
          ? <img src={job.company.avatar} className="avatar" style={{ width: 44, height: 44 }} alt="" />
          : <div className="avatar-placeholder" style={{ width: 44, height: 44, fontSize: 16 }}>🏢</div>
        }
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--t2)', fontSize: 13, marginBottom: 8 }}>
        <Building size={13} /> {job.company?.name || 'Empresa'}
      </div>

      <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>
        {job.description.length > 120 ? job.description.slice(0, 120) + '...' : job.description}
      </p>

      <div style={{ display: 'flex', gap: 14, color: 'var(--t3)', fontSize: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} />{job.location}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} />{formatRelDate(job.created_at)}</span>
        {job.applications_count !== undefined && (
          <span style={{ color: 'var(--t2)' }}>{job.applications_count} candidatos</span>
        )}
      </div>

      {job.salary && (
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: 'var(--success)', marginBottom: 14 }}>
          {job.salary}
        </div>
      )}

      {!isCompany && (
        <button
          onClick={onApply}
          disabled={applied}
          style={{
            width: '100%', padding: '12px', borderRadius: 12, border: 'none', cursor: applied ? 'default' : 'pointer',
            background: applied ? 'rgba(34,197,94,0.1)' : 'var(--grad)',
            color: applied ? 'var(--success)' : '#fff',
            fontWeight: 700, fontSize: 15, fontFamily: "'DM Sans',sans-serif",
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'all .2s',
          }}>
          {applied ? '✓ Candidatura enviada' : '📩 Candidatar-se'}
        </button>
      )}
    </motion.div>
  );
}

function CreateJobModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { currentUser } = useStore();
  const [form, setForm] = useState({ title: '', description: '', location: '', salary: '', type: 'CLT' as Job['type'], category: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.description) return;
    setLoading(true);
    if (isConfigured && currentUser) {
      await supabase.from('jobs').insert({ ...form, company_id: currentUser.id, is_active: true });
    }
    setLoading(false);
    onCreated();
  }

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28 }}
        onClick={e => e.stopPropagation()}
        style={{ background: 'var(--bg2)', borderRadius: '28px 28px 0 0', padding: '24px 20px 32px', width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, margin: 0 }}>💼 Nova Vaga</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input className="input" placeholder="Título da vaga *" value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          <textarea className="input" placeholder="Descrição da vaga *" value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            style={{ resize: 'none', height: 100 }} required />
          <input className="input" placeholder="Localização" value={form.location}
            onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
          <input className="input" placeholder="Salário / Remuneração" value={form.salary}
            onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} />

          <div>
            <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 8px' }}>Tipo de contrato</p>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['CLT', 'PJ', 'Freelance', 'Estágio'] as const).map(t => (
                <button key={t} type="button" onClick={() => setForm(f => ({ ...f, type: t }))}
                  style={{
                    flex: 1, padding: '8px', borderRadius: 10, border: `1.5px solid ${form.type === t ? 'var(--red)' : 'var(--border)'}`,
                    background: form.type === t ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                    color: form.type === t ? 'var(--red)' : 'var(--t2)',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>{t}</button>
              ))}
            </div>
          </div>

          <button className="btn-grad" type="submit" disabled={loading || !form.title}
            style={{ padding: '15px' }}>
            {loading ? <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> : 'Publicar vaga'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

function formatRelDate(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 86400000) return 'hoje';
  if (diff < 172800000) return 'ontem';
  return `há ${Math.floor(diff / 86400000)} dias`;
}
