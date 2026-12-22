import { Store } from "../../src/gateway/store.js";
import type { ToolDef } from "../../src/tools/cron.js";
import { buildAdminTools } from "../../src/tools/admin.js";
import { buildAgentsTools } from "../../src/tools/agents.js";
import { buildChannelsTools } from "../../src/tools/channels.js";
import { buildChatTools } from "../../src/tools/chat.js";
import { buildConfigTools } from "../../src/tools/config.js";
import { buildCronTools } from "../../src/tools/cron.js";
import { buildCronTemplateTools } from "../../src/tools/cronTemplates.js";
import { buildDeviceTools } from "../../src/tools/device.js";
import { buildDoctorTools } from "../../src/tools/doctor.js";
import { buildExecApprovalTools } from "../../src/tools/execApproval.js";
import { buildIntrospectTools } from "../../src/tools/introspect.js";
import { buildLogsTools } from "../../src/tools/logs.js";
import { buildModelsTools } from "../../src/tools/models.js";
import { buildNodeTools } from "../../src/tools/node.js";
import { buildPluginApprovalTools } from "../../src/tools/pluginApproval.js";
import { buildSecretsTools } from "../../src/tools/secrets.js";
import { buildSessionsTools } from "../../src/tools/sessions.js";
import { buildSetupTools } from "../../src/tools/setup.js";
import { buildSkillsTools } from "../../src/tools/skills.js";
import { buildStatusTools } from "../../src/tools/status.js";
import { buildTalkTools } from "../../src/tools/talk.js";
import { buildToolsCatalogTools } from "../../src/tools/toolsCatalog.js";
import { buildTtsTools } from "../../src/tools/tts.js";
import { buildUsageTools } from "../../src/tools/usage.js";
import { buildVoicewakeTools } from "../../src/tools/voicewake.js";
import { buildWizardTools } from "../../src/tools/wizard.js";
import { makeMockClient } from "./mock-client.js";

/**
 * Aggregate every tool exposed by every builder, exactly the way index.ts does
 * at startup. If a new tool category is added, register it here too — the
 * collisions test below will catch the mistake of forgetting to register it
 * in index.ts (different failure mode, same root cause).
 */
export function buildAllTools(): ToolDef[] {
  const { client } = makeMockClient();
  const store = new Store("/tmp/__architectural-test__", "store.json");
  const setupHooks = {
    reconfigure: async () => {},
    envOverride: () => ({ gatewayUrl: undefined, tokenSet: false, passwordSet: false }),
  };
  return [
    ...buildSetupTools(store, setupHooks),
    ...buildDeviceTools(client, store),
    ...buildIntrospectTools(client, store),
    ...buildStatusTools(client),
    ...buildSessionsTools(client),
    ...buildChatTools(client),
    ...buildLogsTools(client),
    ...buildAgentsTools(client),
    ...buildChannelsTools(client),
    ...buildModelsTools(client),
    ...buildUsageTools(client),
    ...buildCronTools(client),
    ...buildCronTemplateTools(client),
    ...buildConfigTools(client),
    ...buildSecretsTools(client),
    ...buildSkillsTools(client),
    ...buildToolsCatalogTools(client),
    ...buildAdminTools(client),
    ...buildExecApprovalTools(client),
    ...buildPluginApprovalTools(client),
    ...buildWizardTools(client),
    ...buildDoctorTools(client),
    ...buildNodeTools(client),
    ...buildTtsTools(client),
    ...buildTalkTools(client),
    ...buildVoicewakeTools(client),
  ];
}
