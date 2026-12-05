'use strict';
const { systemPreferences, shell } = require('electron');
const { execFile } = require('child_process');

/** Estado das permissões do sistema operacional para ser acessado. */
async function status() {
  if (process.platform === 'darwin') {
    const screen = systemPreferences.getMediaAccessStatus('screen');
    const accessibility = systemPreferences.isTrustedAccessibilityClient(false);
    return {
      platform: 'darwin',
      items: [
        {
          key: 'screen',
          title: 'Gravação de Tela',
          desc: 'Necessária para mostrar esta tela a quem conectar.',
          granted: screen === 'granted',
          state: screen,
        },
        {
          key: 'accessibility',
          title: 'Acessibilidade',
          desc: 'Necessária para quem conectar mover o mouse e digitar aqui.',
          granted: accessibility,
          state: accessibility ? 'granted' : 'denied',
        },
      ],
    };
  }
  if (process.platform === 'win32') {
    const elevated = await isElevated();
    return {
      platform: 'win32',
      items: [
        { key: 'screen', title: 'Captura de tela', desc: 'Liberada no Windows sem configuração.', granted: true, state: 'granted' },
        { key: 'input', title: 'Mouse e teclado', desc: 'Liberado para janelas comuns.', granted: true, state: 'granted' },
        {
          key: 'elevated',
          title: 'Executando como administrador',
          desc: elevated
            ? 'Pode controlar também janelas abertas como administrador.'
            : 'Opcional. Sem isso, janelas abertas como administrador (e o aviso do UAC) não recebem mouse e teclado.',
          granted: elevated,
          optional: true,
          state: elevated ? 'granted' : 'denied',
        },
      ],
    };
  }
  return { platform: process.platform, items: [] };
}

function isElevated() {
  return new Promise((resolve) => {
    execFile('net', ['session'], { windowsHide: true }, (err) => resolve(!err));
  });
}

function open(key) {
  if (process.platform === 'darwin') {
    if (key === 'accessibility') {
      systemPreferences.isTrustedAccessibilityClient(true);
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
    } else if (key === 'screen') {
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
    }
  }
}

module.exports = { status, open };
