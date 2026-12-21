import fs from 'node:fs';
import path from 'node:path';
import * as PELibrary from 'pe-library';
import * as ResEdit from 'resedit';

const [exePath, iconPath] = process.argv.slice(2);
if (!exePath || !iconPath) {
  console.error('用法：node windows/brand-exe.mjs <Xingjing.exe> <Icon.ico>');
  process.exit(2);
}

const exe = PELibrary.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const resources = PELibrary.NtExecutableResource.from(exe);
const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(iconPath));
const iconGroups = ResEdit.Resource.IconGroupEntry.fromEntries(resources.entries);
for (const group of iconGroups) {
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    resources.entries,
    group.id,
    group.lang,
    iconFile.icons.map((icon) => icon.data)
  );
}

const versionInfo = ResEdit.Resource.VersionInfo.fromEntries(resources.entries)[0];
if (versionInfo) {
  versionInfo.setFileVersion('1.3.6', 1033);
  versionInfo.setProductVersion('1.3.6', 1033);
  versionInfo.setStringValues(
    { lang: 1033, codepage: 1200 },
    {
      CompanyName: 'Xingjing',
      FileDescription: '星镜工作室',
      FileVersion: '1.3.6',
      InternalName: 'Xingjing.exe',
      LegalCopyright: 'Includes Electron; Copyright (C) GitHub, Inc.',
      OriginalFilename: 'Xingjing.exe',
      ProductName: '星镜',
      ProductVersion: '1.3.6'
    }
  );
  versionInfo.outputToResourceEntries(resources.entries);
}

resources.outputResource(exe);
const temporary = `${exePath}.tmp`;
fs.writeFileSync(temporary, Buffer.from(exe.generate()));
fs.renameSync(temporary, path.resolve(exePath));
