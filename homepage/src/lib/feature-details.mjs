// Each feature page is described by one file in ./feature-content/ (copy, illustration plan, agent panel).
import authentication from './feature-content/authentication.mjs';
import organization from './feature-content/organization.mjs';
import permissions from './feature-content/permissions.mjs';
import audit from './feature-content/audit.mjs';
import approvals from './feature-content/approvals.mjs';
import lifecycles from './feature-content/lifecycles.mjs';
import notifications from './feature-content/notifications.mjs';
import mail from './feature-content/mail.mjs';
import database from './feature-content/database.mjs';
import storage from './feature-content/storage.mjs';
import printing from './feature-content/printing.mjs';
import agents from './feature-content/agents.mjs';
import knowledge from './feature-content/knowledge.mjs';
import plugins from './feature-content/plugins.mjs';
import agentReady from './feature-content/agent-ready.mjs';
import jobs from './feature-content/jobs.mjs';
import multiApp from './feature-content/multi-app.mjs';
import multiTenant from './feature-content/multi-tenant.mjs';
import deployment from './feature-content/deployment.mjs';
import highAvailability from './feature-content/high-availability.mjs';

export const details = {
  authentication,
  organization,
  permissions,
  audit,
  approvals,
  lifecycles,
  notifications,
  mail,
  database,
  storage,
  printing,
  agents,
  knowledge,
  plugins,
  'agent-ready': agentReady,
  jobs,
  'multi-app': multiApp,
  'multi-tenant': multiTenant,
  deployment,
  'high-availability': highAvailability,
};
