import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../lib/api.js';
import { CREDIT_COSTS } from '../lib/credits.js';
import AppNav from '../components/AppNav.jsx';
import CreateFormModal from '../components/CreateFormModal.jsx';
import { useRandomTextColors } from '../lib/randomTextColors.js';
import './Dashboard.css';

function heatState(form) {
  if (form.status !== 'published') return 'draft';
  return form.responseCount > 0 ? 'answered' : 'published';
}

function heatLabel(form) {
  if (form.status !== 'published') return 'Draft';
  return form.responseCount > 0 ? 'Collecting responses' : 'Published';
}

export default function Dashboard() {
  const { token, user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [forms, setForms] = useState(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [duplicatingId, setDuplicatingId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const rootRef = useRandomTextColors();

  const load = useCallback(async () => {
    try {
      const data = await api.listForms(token);
      setForms(data.forms);
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateFromTemplate(template) {
    setCreating(true);
    setError('');
    try {
      const { form } = await api.createForm(token, {
        title: template?.title ?? 'Untitled form',
        description: template?.description ?? '',
        isTest: template?.isTest === true,
      });
      if (template?.questions?.length) {
        await api.updateForm(token, form.id, { questions: template.questions });
      }
      await refreshUser();
      navigate(`/forms/${form.id}/edit`);
    } catch (err) {
      setError(err.message);
      setShowCreateModal(false);
    } finally {
      setCreating(false);
    }
  }

  async function handleCreateTest() {
    setCreating(true);
    setError('');
    try {
      const { form } = await api.createForm(token, { title: 'Untitled test', isTest: true });
      await api.updateForm(token, form.id, {
        questions: [{ type: 'short_text', label: 'Your name', description: '', options: [], required: true }],
      });
      await refreshUser();
      navigate(`/forms/${form.id}/edit`);
    } catch (err) {
      setError(err.message);
      setShowCreateModal(false);
    } finally {
      setCreating(false);
    }
  }

  async function handleGenerateWithAi(prompt) {
    setError('');
    const { form } = await api.generateFormWithAi(token, prompt);
    await refreshUser();
    navigate(`/forms/${form.id}/edit`);
  }

  async function handleDelete(formId, title) {
    if (!window.confirm(`Delete "${title}"? This also deletes its responses. This can't be undone.`)) return;
    await api.deleteForm(token, formId);
    load();
  }

  async function handleDuplicate(formId) {
    setDuplicatingId(formId);
    setError('');
    try {
      await api.duplicateForm(token, formId);
      await refreshUser();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setDuplicatingId(null);
    }
  }

  async function handleTogglePublish(form) {
    if (form.status === 'published') {
      await api.unpublishForm(token, form.id);
    } else {
      try {
        await api.publishForm(token, form.id);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }

  async function handleUpgrade() {
    try {
      await api.upgrade(token);
    } catch (err) {
      setError(err.message);
      return;
    }
    await refreshUser();
    load();
  }

  function handleCopyLink(slug, formId) {
    const url = `${window.location.origin}/f/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(formId);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="app-shell" ref={rootRef}>
      <AppNav />
      <main className="container dashboard">
        <div className="spread dashboard-header">
          <div>
            <h1 className="display-heading">Your forms, surveys and tests</h1>
            <p className="muted">Create, share and review results in one place.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)} disabled={creating}>
            {creating ? 'Creating…' : 'Create new'}
          </button>
        </div>

        {user?.plan === 'free' && (
          <div className="card usage-banner">
            <div>
              <p className="usage-banner-title">{user.credits} credits remaining</p>
              <p className="muted usage-banner-body">
                Creating or duplicating a form, collecting a response and using AI all use credits.
                Pro has unlimited credits.
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleUpgrade}>
              Upgrade to Pro
            </button>
          </div>
        )}

        {error && <p className="error-text">{error}</p>}

        {forms === null ? (
          <p className="muted">Loading…</p>
        ) : forms.length === 0 ? (
          <div className="card empty-state">
            <h2>No forms, surveys, or tests yet.</h2>
            <p className="muted">Build your first one — it takes about two minutes.</p>
            <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)} disabled={creating}>
              Create your first one
            </button>
          </div>
        ) : (
          <div className="form-grid">
            {forms.map((form) => (
              <div key={form.id} className="card card-interactive form-card scroll-fade-in">
                <div className="row form-card-status">
                  <span className="heat-dot" data-state={heatState(form)} />
                  <span className="tag-mono">{form.isTest ? 'TEST · ' : ''}
                    {heatLabel(form).toUpperCase()}</span>
                </div>
                <h2 className="form-card-title">{form.title}</h2>
                <p className="muted form-card-desc">{form.description || 'No description yet.'}</p>
                <p className="tag-mono form-card-count">
                  {form.responseCount} response{form.responseCount === 1 ? '' : 's'}
                </p>
                <div className="form-card-actions">
                  <Link to={`/forms/${form.id}/edit`} className="btn btn-secondary btn-sm">
                    Edit
                  </Link>
                  <Link to={`/forms/${form.id}/responses`} className="btn btn-secondary btn-sm">
                    Results
                  </Link>
                  <button type="button" className={`btn btn-sm form-card-publish ${form.status === 'published' ? 'btn-secondary' : 'btn-primary'}`} onClick={() => handleTogglePublish(form)}>
                    {form.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                </div>
                <div className="form-card-more">
                  {form.status === 'published' && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleCopyLink(form.slug, form.id)}>
                      {copiedId === form.id ? 'Link copied' : 'Copy link'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDuplicate(form.id)}
                    disabled={duplicatingId === form.id}
                    title={`Costs ${CREDIT_COSTS.duplicateForm} credits`}
                  >
                    {duplicatingId === form.id ? 'Duplicating…' : 'Duplicate'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm form-card-delete"
                    onClick={() => handleDelete(form.id, form.title)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <CreateFormModal
          creating={creating}
          onClose={() => setShowCreateModal(false)}
          onPick={handleCreateFromTemplate}
          canCreateTest={user?.role === 'teacher'}
          onCreateTest={handleCreateTest}
          onGenerateAi={handleGenerateWithAi}
          aiCreditCost={CREDIT_COSTS.generateForm}
          createCreditCost={CREDIT_COSTS.createForm}
        />
      )}
    </div>
  );
}
