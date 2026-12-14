import { constants } from 'node:fs';
import { access, chmod, copyFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { project } from '../server/environment.mjs';

export async function prepareEnvironment(root = project) {
  const target = new URL('.env.local', root);
  try {
    await copyFile(new URL('.env.example', root), target, constants.COPYFILE_EXCL);
    await chmod(target, 0o600);
    return 'created';
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    await access(target, constants.R_OK);
    return 'preserved';
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Node.js 22 이상이 필요합니다. nvm use 후 다시 실행하세요.');
    const status = await prepareEnvironment();
    console.log(status === 'created' ? '.env.local을 .env.example에서 준비했습니다.' : '기존 .env.local을 그대로 유지했습니다.');
    console.log('Gemini 음성을 사용하려면 .env.local에 본인의 API 키와 사용 가능한 모델을 설정하세요.');
    console.log('다음: npm run doctor → npm run dev');
  } catch (error) {
    console.error(`설정 준비 실패: ${error.code || error.message}`);
    process.exitCode = 1;
  }
}
