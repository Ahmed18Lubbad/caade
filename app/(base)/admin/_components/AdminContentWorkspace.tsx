import { type Dispatch, type SetStateAction, type FormEvent } from 'react';
import ImageField from './ImageField';
import { fieldForEnglishTitle, formatSdgGoals, itemLabel } from '../_lib/admin-utils';
import type { ContentItem, SitePayload } from '../_lib/admin-utils';
import { sections } from '../_lib/content-schema';
import type { Field, Section } from '../_lib/content-schema';
import styles from './admin.module.css';

type RecordMap = Record<string, unknown>;

interface AdminWorkspaceProps {
  active: Section;
  activeSection: string;
  editingId: string | null;
  profileRevision: number;
  editing: boolean;
  records: ContentItem[];
  payload: SitePayload;
  busy: boolean;
  beginNew: () => void;
  setActiveSection: Dispatch<SetStateAction<string>>;
  clearNotice: () => void;
  setEditingId: Dispatch<SetStateAction<string | null>>;
  saveEditor: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
}

interface RenderFieldContext {
  active: Section;
  arabicRecord: RecordMap | null;
  englishRecord: RecordMap | null;
  galleryRecord: RecordMap;
  payload: SitePayload;
}

function renderField(field: Field, { active, arabicRecord, englishRecord, galleryRecord, payload }: RenderFieldContext) {
  const renderInput = (name: string, label: string, value: unknown, type = 'text') => (
    <label
      className={field.type === 'textarea' || field.type === 'sdgs' ? 'wide-field' : ''}
      key={name}
    >
      {label}
      {field.type === 'textarea' || field.type === 'sdgs' ? (
        <textarea
          name={name}
          defaultValue={field.type === 'sdgs' ? formatSdgGoals(value) : ((value || '') as string)}
          rows={field.type === 'sdgs' ? 6 : 4}
          placeholder={field.type === 'sdgs' ? 'SDG 1 | الاسم بالعربية | English name' : undefined}
        />
      ) : field.type === 'image' ? (
        <ImageField name={name} fileName={`file.${field.key}`} label={label} value={value as string} />
      ) : (
        <input name={name} type={type} defaultValue={(value || '') as string} />
      )}
    </label>
  );

  if (field.localized) {
    const arabicValue =
      active.kind === 'profile'
        ? arabicRecord?.[field.key]
        : active.gallery
          ? galleryRecord[field.key]
          : arabicRecord?.[field.key];
    const englishKey = field.specialEnKey || field.key;
    const englishValue =
      active.kind === 'profile'
        ? englishRecord?.[field.key]
        : active.gallery
          ? galleryRecord[englishKey]
          : englishRecord?.[englishKey];
    return (
      <div className={`admin-fields ${styles.fullWidth}`} key={`group-${field.key}`}>
        {renderInput(`ar.${field.key}`, field.label, arabicValue, field.type || 'text')}
        {renderInput(
          `en.${field.key}`,
          field.enLabel || `${field.label} (بالإنجليزية)`,
          englishValue,
          field.type || 'text',
        )}
      </div>
    );
  }

  const value =
    active.kind === 'profile'
      ? arabicRecord?.[field.key]
      : active.gallery
        ? galleryRecord[field.key]
        : (arabicRecord?.[field.key] ?? englishRecord?.[field.key]);

  if (field.type === 'program') {
    const arabicPrograms = (payload.ar?.programs as ContentItem[] | undefined) || [];
    const englishPrograms = (payload.en?.programs as ContentItem[] | undefined) || [];
    return (
      <label className="wide-field" key={field.key}>
        {field.label}
        <select name={`shared.${field.key}`} defaultValue={String(value || '')}>
          <option value="">دون برنامج</option>
          {arabicPrograms.map((program) => {
            const id = String(program.id || '');
            if (!id) return null;
            const englishProgram = englishPrograms.find((candidate) => candidate.id === id);
            const arabicTitle = String(program.title || program.titleEn || id);
            const englishTitle = String(englishProgram?.title || englishProgram?.titleEn || '');
            const title = englishTitle && englishTitle !== arabicTitle
              ? `${arabicTitle} — ${englishTitle}`
              : arabicTitle;
            return <option key={id} value={id}>{title}</option>;
          })}
        </select>
      </label>
    );
  }

  return renderInput(
    `shared.${field.key}`,
    field.label,
    value,
    field.type === 'date' ? 'date' : field.type || 'text',
  );
}

export default function AdminContentWorkspace({
  active,
  activeSection,
  editingId,
  profileRevision,
  editing,
  records,
  payload,
  busy,
  beginNew,
  setActiveSection,
  clearNotice,
  setEditingId,
  saveEditor,
  deleteItem,
}: AdminWorkspaceProps) {
  const arabicRecord: RecordMap | null =
    active.kind === 'profile'
      ? ((payload?.ar?.profile as RecordMap | undefined) || ({} as RecordMap))
      : active.gallery
        ? null
        : ((payload?.ar?.[active.key] as ContentItem[] | undefined) || []).find(
            (item) => item.id === editingId,
          ) || ({} as RecordMap);
  const englishRecord: RecordMap | null =
    active.kind === 'profile'
      ? ((payload?.en?.profile as RecordMap | undefined) || ({} as RecordMap))
      : active.gallery
        ? null
        : ((payload?.en?.[active.key] as ContentItem[] | undefined) || []).find(
            (item) => item.id === editingId,
          ) || ({} as RecordMap);
  const galleryRecord: RecordMap = active.gallery ? records.find((item) => item.id === editingId) || {} : {};
  const shouldShowForm = active.kind === 'profile' || editing;
  const renderActiveField = (field: Field) =>
    renderField(field, { active, arabicRecord, englishRecord, galleryRecord, payload });

  return (
    <>
      <div className="admin-header">
        <div>
          <p className="eyebrow">لوحة الموقع</p>
          <h1 className={styles.sectionHeading}>إدارة المحتوى</h1>
        </div>
        {active.kind !== 'profile' && !editing && (
          <button className="button button-gold" type="button" onClick={beginNew}>
            إضافة محتوى
          </button>
        )}
      </div>

      <div className="admin-toolbar">
        <nav className="admin-tabs" aria-label="أقسام إدارة المحتوى">
          {sections.map((section) => (
            <button
              key={section.key}
              className={`admin-tab${activeSection === section.key ? ' is-active' : ''}`}
              type="button"
              onClick={() => {
                setActiveSection(section.key);
                setEditingId(null);
                clearNotice();
              }}
            >
              {section.label}
            </button>
          ))}
        </nav>
      </div>

      <p className={styles.sectionIntro}>
        الإضافة والتعديل والحذف هنا تُحفظ في قاعدة مشتركة وتظهر للزوار دون إعادة نشر الموقع.
      </p>

      {shouldShowForm && (
        <form
          className="admin-form"
          key={`${activeSection}-${active.kind === 'profile' ? profileRevision : editingId || 'profile'}`}
          onSubmit={saveEditor}
        >
          {active.kind !== 'profile' && (
            <h2 className={styles.formHeading}>{editing ? 'تعديل المحتوى' : 'إضافة محتوى جديد'}</h2>
          )}
          {active.fields.map(renderActiveField)}
          <div className={`admin-form-actions ${styles.fullWidth}`}>
            <button className="button button-gold" type="submit" disabled={busy}>
              {busy
                ? 'جارٍ الحفظ…'
                : active.kind === 'profile'
                  ? 'حفظ بيانات الجمعية'
                  : 'حفظ التغييرات'}
            </button>
            {active.kind !== 'profile' && editing && (
              <button
                className={`button admin-cancel`}
                type="button"
                onClick={() => setEditingId(null)}
              >
                إلغاء
              </button>
            )}
          </div>
        </form>
      )}

      {active.kind !== 'profile' && !editing && (
        <div className="admin-items">
          {records.length === 0 ? (
            <p className="admin-empty">
              لا يوجد محتوى في هذا القسم بعد. استخدم زر الإضافة لإضافة أول عنصر.
            </p>
          ) : (
            records.map((item, index) => {
              const englishItem = active.gallery
                ? item
                : ((payload.en?.[active.key] as ContentItem[]) || []).find((entry) => entry.id === item.id);
              return (
                <article className="admin-item" key={item.id || index}>
                  <div className="admin-item-info">
                    <strong>{itemLabel(item, active)}</strong>
                    <small>
                      {active.gallery
                        ? (item.titleEn as string) || item.id
                        : englishItem
                          ? itemLabel(englishItem, active)
                          : item.id}
                    </small>
                  </div>
                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="item-edit"
                      onClick={() => {
                        setEditingId(item.id as string);
                        clearNotice();
                      }}
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      className="item-delete"
                      disabled={busy}
                      onClick={() => deleteItem(item.id as string)}
                    >
                      حذف
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      <p className={styles.footerNote}>
        روابط الصور تدعم صور الموقع الحالية. يمكنك أيضاً رفع صورة إلى مخزن الموقع من هذا النموذج.
      </p>
    </>
  );
}
