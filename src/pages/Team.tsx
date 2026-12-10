import { useEffect, useState } from 'react';
import { api, date, errText } from '../api';
import { formatPhone } from '../countries';
import { Avatar, Badge, Card, Empty, Field, Icon, Modal, PageHeader, PhoneInput, Switch, useToast } from '../ui';

interface Member { id: string; name: string; phone: string; active: boolean; createdAt: string; founder: boolean; me: boolean }
interface TeamData { canManage: boolean; members: Member[] }

/** Équipe du back-office : seul le fondateur (1er Super Admin) ajoute, désactive ou retire des membres ; son compte est protégé */
export default function Team() {
  const toast = useToast();
  const [data, setData] = useState<TeamData | null>(null);
  const [adding, setAdding] = useState(false);
  useEffect(() => { api<TeamData>('/admin/team').then(setData).catch(() => {}); }, []);
  const manage = !!data?.canManage;

  const setActive = async (m: Member, active: boolean) => {
    try {
      setData(await api<TeamData>(`/admin/team/${m.id}`, { method: 'PATCH', body: { active } }));
      toast(active ? `${m.name} a de nouveau accès au back-office` : `${m.name} n’a plus accès au back-office`);
    } catch (e) {
      toast(errText(e));
    }
  };
  const remove = async (m: Member) => {
    if (!confirm(`Retirer ${m.name} de l’équipe ? Son accès au back-office sera supprimé.`)) return;
    try {
      setData(await api<TeamData>(`/admin/team/${m.id}`, { method: 'DELETE' }));
      toast(`${m.name} a été retiré de l’équipe`);
    } catch (e) {
      toast(errText(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Équipe"
        subtitle={manage ? 'Les membres ont accès à tout le back-office VITE. Vous seul pouvez les ajouter, les désactiver ou les retirer.' : 'Seul le fondateur ajoute ou retire des membres de l’équipe.'}
        actions={manage && <button className="btn" onClick={() => setAdding(true)}><Icon name="plus" size={15} />Ajouter un membre</button>}
      />
      <Card>
        {!data ? <Empty icon="shield">Chargement…</Empty> : (
          <div className="table-scroll">
            <table className="list">
              <thead><tr><th>Membre</th><th>Depuis</th><th>Accès</th>{manage && <th />}</tr></thead>
              <tbody>
                {data.members.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <Avatar name={m.name} />
                        <div>
                          {m.name}{m.me && <span className="muted"> (vous)</span>}{m.founder && <> <Badge color="green">Fondateur</Badge></>}
                          <span className="sub">{formatPhone(m.phone)}</span>
                        </div>
                      </div>
                    </td>
                    <td>{date(m.createdAt)}</td>
                    <td>{manage && !m.founder ? <Switch checked={m.active} onChange={(v) => setActive(m, v)} label={m.active ? 'Désactiver' : 'Réactiver'} /> : m.active ? 'Actif' : 'Désactivé'}</td>
                    {manage && (
                      <td>{m.founder ? <span className="muted"><Icon name="shield" size={15} /> Protégé</span> : <button className="btn secondary" onClick={() => remove(m)}>Retirer</button>}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {adding && <AddMember onClose={() => setAdding(false)} onDone={(d) => { setData(d); setAdding(false); }} />}
    </>
  );
}

function AddMember({ onClose, onDone }: { onClose: () => void; onDone: (d: TeamData) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    try {
      onDone(await api<TeamData>('/admin/team', { method: 'POST', body: { name: name.trim(), phone, password } }));
      toast(`${name.trim()} fait partie de l’équipe`);
    } catch (e) {
      setError(errText(e));
    }
  };
  return (
    <Modal
      title="Ajouter un membre"
      subtitle="Il se connecte au back-office VITE avec ce numéro et ce mot de passe, et peut le changer ensuite."
      onClose={onClose}
      footer={<><button className="btn secondary" onClick={onClose}>Annuler</button><button className="btn" disabled={!name.trim() || !phone || password.length < 8} onClick={submit}>Ajouter</button></>}
    >
      <Field label="Nom"><input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} /></Field>
      <PhoneInput label="Téléphone" value={phone} onChange={setPhone} />
      <Field label="Mot de passe" hint="8 caractères minimum"><input type="password" value={password} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} /></Field>
      {error && <p className="muted" style={{ color: 'var(--orange)' }}>{error}</p>}
    </Modal>
  );
}
