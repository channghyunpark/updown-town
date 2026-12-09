import { getAppVersion } from '../appVersion';
import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './version-switcher.css';
export default function VersionSwitcher({ onRestart, restartFailed }: { onRestart: () => void; restartFailed: boolean }) {
  const version = getAppVersion();
  const [activeDialog, setActiveDialog] = useState<HTMLDialogElement | null>(null);
  useEffect(() => {
    // Native modal dialogs make outside controls inert. Keep the controls in the active dialog.
    const update = () => {
      const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
      setActiveDialog(dialogs.length ? dialogs[dialogs.length - 1] : null);
    };
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    update();
    return () => observer.disconnect();
  }, []);
  const controls = <nav className="version-switcher" aria-label="앱 버전 선택"><span>VERSION</span><a href="/ver1" aria-current={version === 'ver1' ? 'page' : undefined} title="이전 이야기 지도 버전">ver1</a><a href="/ver2" aria-current={version === 'ver2' ? 'page' : undefined} title="새로운 투자 여정 버전">ver2</a><a href="/ver3" aria-current={version === 'ver3' ? 'page' : undefined} title="이야기와 투자가 이어지는 통합 마을">ver3</a><button className="version-restart" onClick={onRestart} aria-label={`${version} 진행 초기화하고 처음으로`} title={`${version}의 진행과 계좌를 초기화하고 시작 화면으로 돌아가기`}><RotateCcw size={13} />처음으로</button>{restartFailed && <p className="version-restart-error" role="alert">저장 공간을 바꾸지 못했어요. 브라우저 설정을 확인한 뒤 다시 눌러 주세요.</p>}</nav>;
  return activeDialog ? createPortal(controls, activeDialog) : controls;
}
