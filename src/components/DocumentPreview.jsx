import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './Modal';
import { Spinner } from './Loader';
import { getSignedUrl } from '../lib/storage';
import { friendlyError } from '../lib/utils';

export default function DocumentPreview({ doc, onClose }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let alive = true;
    getSignedUrl(doc.file_path)
      .then((u) => alive && setUrl(u))
      .catch((e) => { toast.error(friendlyError(e)); onClose(); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.file_path]);

  const download = async () => {
    try {
      const u = await getSignedUrl(doc.file_path, doc.file_name);
      window.open(u, '_blank');
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  return (
    <Modal
      title={doc.file_name}
      onClose={onClose}
      wide
      footer={<button className="btn btn-primary" onClick={download}><Download size={16} /> Download</button>}
    >
      {!url ? (
        <div className="page-loader"><Spinner size={26} /></div>
      ) : doc.mime_type === 'application/pdf' ? (
        <iframe title={doc.file_name} src={url} className="preview-frame" />
      ) : (
        <img src={url} alt={doc.file_name} className="preview-img" />
      )}
    </Modal>
  );
}
