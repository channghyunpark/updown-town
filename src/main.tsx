import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import AppV1 from './AppV1.tsx'
import AppV3 from './AppV3.tsx'
import { getAppVersion } from './appVersion'
import VersionSwitcher from './components/VersionSwitcher'
import { restartVersion } from './restartVersion'
import './index.css'

const ActiveApp = getAppVersion() === 'ver3' ? AppV3 : getAppVersion() === 'ver1' ? AppV1 : App;
document.title = `Up Down Town · ${getAppVersion()}`;

function AppRoot() {
  const [run, setRun] = React.useState(0);
  const [restartFailed, setRestartFailed] = React.useState(false);
  function restart() {
    if (!restartVersion(getAppVersion())) { setRestartFailed(true); return; }
    setRestartFailed(false);
    // Remount all nested views, drafts, dialogs and onboarding steps as well as the account.
    setRun(value => value + 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  return <><ActiveApp key={run} /><VersionSwitcher onRestart={restart} restartFailed={restartFailed} /></>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppRoot />
  </React.StrictMode>,
)
