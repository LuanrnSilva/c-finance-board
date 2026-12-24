# Financiamentos
- [x] Criar armazenamento compartilhado seguro e operações atômicas.
- [x] Implementar cálculos Price/SAC, inferência e amortização com testes.
- [x] Criar cadastro com banco, cronograma, pagamentos e simuladores.
- [x] Verificar fluxo real, telas e testes.

# Adaptação para celulares
- [x] Ajustar navegação, margens seguras, formulários e listas.
- [x] Ajustar gráficos e telas de dívidas para telas estreitas.
- [x] Conferir telas e diálogos autenticados nos tamanhos dos dois celulares e no computador.

# Convites e configurações
- [x] Corrigir retorno ao convite após login e aceite seguro com migração de todos os dados.
- [x] Atualizar membros e convites após aceite; conferir políticas por grupo e cartões compartilhados nas duas contas.
- [x] Usar perfil real, salvar nome/e-mail e preferências, ativar tema e formulário de mudança de senha.
- [x] Remover exclusão fictícia de conta e avisar que notificações automáticas não estão ativadas.
- [x] Validar aceite real, repetição, retorno ao convite, perfil, tema e avisos persistidos; 19 testes de regressão passaram.
- [ ] Concluir verificação em duas etapas — serviço recusou cadastro de fator na sessão de teste; precisa de sessão normal do usuário.
- [ ] Validar troca efetiva de senha e confirmação de novo e-mail — requer ação do titular, sem alterar suas credenciais durante testes.
- [ ] Enviar convites por e-mail — depende de configurar um domínio de envio do usuário.

# Sugestões de despesas e formulário
- [x] Adicionar sugestão de valor, categoria e cartão por Lovable AI, sem salvar automaticamente.
- [x] Ajustar teclados de valor/data e alvos de toque nos formulários de transações.
- [x] Executar testes de sugestão, valores com vírgula e regressões — 23 testes passaram; compilação sem erros.
- [ ] Validar sugestão real autenticada e uso nos dois celulares — precisa que o usuário entre na prévia; sessão indisponível e emissão automática não encontrou sua conta.

# Despesas mensais programadas
- [x] Criar agendamentos compartilhados e geração mensal sem duplicações.
- [x] Adicionar cadastro, edição, pausa, encerramento e próximas cobranças em Transações.
- [x] Testar datas mensais e regressões — 30 testes passaram; armazenamento e execução diária confirmados.
- [ ] Validar cadastro e lançamentos reais nos dois celulares — sessão recebida vazia e renovação não encontrou a conta; requer entrar na prévia.
# Gastos importados e edição de cartões
- [ ] Conferir pagamentos por parcela, integração ao saldo/relatórios e projeção sem duplicação.
- [ ] Conferir a tela Importados e edição de nome, cor, bandeira e apelido dos cartões.
