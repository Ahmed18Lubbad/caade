import { useEffect, useState } from 'react';
import styles from './admin.module.css';

export default function ImageField({ name, fileName, label, value }) {
  const [preview, setPreview] = useState(value || '');
  useEffect(() => {
    setPreview(value || '');
  }, [value]);

  function pickFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  return (
    <span className={styles.photoField}>
      <input
        name={name}
        type="text"
        defaultValue={value || ''}
        placeholder="/media/site/... أو https://..."
        onChange={(event) => setPreview(event.target.value)}
      />
      {preview && <img className={styles.photoPreview} src={preview} alt={`معاينة ${label}`} />}
      <input
        name={fileName}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        onChange={pickFile}
      />
      <small className={styles.photoHint}>
        اختر صورة جديدة (حتى 8 ميغابايت)، أو أدخل رابط صورة موجودة.
      </small>
    </span>
  );
}
