import ImageField from './ImageField';
import { fieldForEnglishTitle, formatSdgGoals, itemLabel } from '../_lib/admin-utils';
import { sections } from '../_lib/content-schema';
import styles from './admin.module.css';

function renderField(field, { active, arabicRecord, englishRecord, galleryRecord }) {
  const renderInput = (name, label, value, type = 'text') => (
    <label
      className={field.type === 'textarea' || field.type === 'sdgs' ? 'wide-field' : ''}
      key={name}
    >
      {label}
      {field.type === 'textarea' || field.type === 'sdgs' ? (
        <textarea
          name={name}
          defaultValue={field.type === 'sdgs' ? formatSdgGoals(value) : value || ''}
          rows={field.type === 'sdgs' ? 6 : 4}
          placeholder={field.type === 'sdgs' ? 'SDG 1 | الاسم بالعربية | English name' : undefined}
        />
      ) : field.type === 'image' ? (
        <ImageField name={name} fileName={`file.${field.key}`} label={label} value={value} />
      ) : (
        <input name={name} type={type} defaultValue={value || ''} />
      )}
    </label>
  );

  if (field.localized) {
    const arabicValue =
      active.kind === 'profile'
        ? arabicRecord[field.key]
        : active.gallery
          ? galleryRecord[field.key]
          : arabicRecord[field.key];
    const englishKey = field.specialEnKey || field.key;
    const englishValue =
      active.kind === 'profile'
        ? englishRecord[field.key]
        : active.gallery
          ? galleryRecord[englishKey]
          : englishRecord[englishKey];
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
      ? arabicRecord[field.key]
      : active.gallery
        ? galleryRecord[field.key]
        : (arabicRecord[field.key] ?? englishRecord[field.key]);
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
}) {
  const arabicRecord =
    active.kind === 'profile'
      ? payload?.ar?.profile || {}
      : active.gallery
        ? null
        : (payload?.ar?.[active.key] || []).find((item) => item.id === editingId) || {};
  const englishRecord =
    active.kind === 'profile'
      ? payload?.en?.profile || {}
      : active.gallery
        ? null
        : (payload?.en?.[active.key] || []).find((item) => item.id === editingId) || {};
  const galleryRecord = active.gallery ? records.find((item) => item.id === editingId) || {} : {};
  const shouldShowForm = active.kind === 'profile' || editing;
  const renderActiveField = (field) =>
    renderField(field, { active, arabicRecord, englishRecord, galleryRecord });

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
                : (payload.en?.[active.key] || []).find((entry) => entry.id === item.id);
              return (
                <article className="admin-item" key={item.id || index}>
                  <div className="admin-item-info">
                    <strong>{itemLabel(item, active)}</strong>
                    <small>
                      {active.gallery
                        ? item.titleEn || item.id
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
                        setEditingId(item.id);
                        clearNotice();
                      }}
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      className="item-delete"
                      disabled={busy}
                      onClick={() => deleteItem(item.id)}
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
