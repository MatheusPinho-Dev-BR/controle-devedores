# Controle de Devedores

Aplicativo web instalável (PWA), sem servidor de aplicação. Os registros continuam salvos no `localStorage` do aparelho.

## Executar localmente

Sirva esta pasta por HTTP e abra o endereço no navegador. `index.html` aberto diretamente como arquivo não permite instalar o aplicativo nem registrar o service worker. Para instalar em um aparelho Android, publique em um endereço HTTPS e abra-o no Chrome.

## Conferir instalação e uso offline

No Chrome do computador, abra DevTools > Application e confira Manifest, Service Workers e a opção de instalação. No Chrome do Android, abra o endereço publicado, escolha “Instalar aplicativo” no menu e abra pelo ícone instalado. Depois de carregar uma vez, desligue a internet e abra o aplicativo novamente.

## Atualizações

Depois de alterar arquivos do site, incremente a versão em `CACHE_NAME` no início de `sw.js` (por exemplo, de `v1` para `v2`). Isso cria um cache novo; a ativação remove o cache antigo deste aplicativo e preserva os registros locais.
