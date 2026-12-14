# Plantae Acessível — Jardim Sensorial CREIA / ADEVITA

O **Plantae Acessível** é uma aplicação web inclusiva desenvolvida na parceria **UFCIMG Timóteo** e **CREIA / ADEVITA**, voltada ao **Jardim Sensorial**. A plataforma oferece consulta autônoma das espécies via Tags NFC para visitantes e um painel enxuto e seguro de cuidados e regas para a equipe responsável.

## Funcionalidades

* **Catálogo Público Unificado (`index.html`):** Tela inicial direta com boas-vindas ao Jardim Sensorial da ADEVITA, busca instantânea acessível e acesso às fichas sensoriais e botânicas de cada planta (`planta.html?id=...`).
* **Acessibilidade (WCAG):** Audiodescrição nativa em português (Web Speech API), player de vídeo em Libras (canal ADEVITA-MG ou vídeo individual por espécie), widget VLibras, compatibilidade com leitor de tela (TalkBack) e alvos de toque ampliados.
* **Autenticação Institucional Segura:** Acesso administrativo sem exposição de CPFs nem cadastro público, protegido por credenciais em variáveis de ambiente (`ADMIN_USER`, `ADMIN_PASSWORD`, `AUTH_SECRET`), token assinado (`HMAC-SHA256`) e limite de tentativas contra força bruta.
* **Cuidados e Regas Inteligentes com Clima de Timóteo-MG:**
  * Geração automática de cards de rega apenas quando vence o intervalo de dias configurado na planta (`hoje >= próxima rega`), reagendando para `hoje + X dias` ao confirmar.
  * Sincronização automática com dados diários de precipitação de Timóteo-MG (API gratuita **Open-Meteo**, sem chave): chuvas significativas (`>= 5 mm`) em canteiro aberto contabilizam rega natural e recalculam o próximo card automaticamente, além de contar com botão manual **"Choveu hoje"**.
  * Tarefas avulsas e histórico unificado de cuidados e manutenções.
* **Cadastro de Plantas em Lote (`POST /api/plantas/lote`):** Endpoint autenticado para inserção/atualização em massa das espécies (retornando os links `planta.html?id=...` prontos para gravação nos cartões NFC).

## Variáveis de Ambiente do Back-end (Render)

| Variável | Descrição |
| :--- | :--- |
| `DATABASE_URL` | URL JDBC do PostgreSQL (Neon) |
| `DATABASE_USERNAME` | Usuário do banco PostgreSQL |
| `DATABASE_PASSWORD` | Senha do banco PostgreSQL |
| `ADMIN_USER` | Usuário institucional de acesso ao Painel de Gestão |
| `ADMIN_PASSWORD` | Senha institucional de acesso ao Painel de Gestão |
| `AUTH_SECRET` | Segredo aleatório (mín. 16 caracteres) para assinatura dos tokens |
