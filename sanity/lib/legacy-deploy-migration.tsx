import { useEffect, useMemo, useState } from 'react';
import { useClient, type Tool } from 'sanity';

const PROJECT_ID = 'prj_1AuIEdLZYQiBnEJOAOkAoUTcAWVG';
const TEAM_ID = 'team_YfeeGA49khPIp1YWFkwClaVz';
const LEGACY_ID = 'vercel-deploy.9575MdMv2itTeckNN6DSf';
const MIGRATED_ID = LEGACY_ID + '-v4';

const params = { legacyId: LEGACY_ID, projectId: PROJECT_ID };

const migrationNeededQuery = `
  defined(*[_id == $legacyId && _type == "webhook_deploy" && defined(url) && defined(vercelToken)][0]._id)
  && !defined(*[_type == "vercel_deploy" && project.id == $projectId][0]._id)
`;

interface LegacyDeployment {
  name: string;
  url: string;
  vercelToken: string;
  disableDeleteAction?: boolean;
}

interface VercelProject {
  id: string;
  name: string;
  link?: { deployHooks?: { id: string; ref: string }[] };
}

// Keep the original plugin tool and restore its settings after the v3-to-v4 upgrade.
export function withLegacyDeployMigration(tool: Tool): Tool {
  const Deploy = tool.component;

  return {
    ...tool,
    component: function DeployWithMigration(props) {
      const studioClient = useClient({ apiVersion: '2025-01-01' });
      const client = useMemo(
        () => studioClient.withConfig({ useCdn: false, perspective: 'raw' }),
        [studioClient],
      );
      const [available, setAvailable] = useState(false);
      const [busy, setBusy] = useState(false);
      const [message, setMessage] = useState('');
      const [restored, setRestored] = useState(false);

      useEffect(() => {
        let active = true;
        client.fetch<boolean>(migrationNeededQuery, params).then(
          (needed) => { if (active) setAvailable(needed); },
          () => { if (active) setMessage('Unable to check the previous deployment settings.'); },
        );
        return () => { active = false; };
      }, [client]);

      async function restore() {
        setBusy(true);
        setMessage('');
        try {
          const needed = await client.fetch<boolean>(migrationNeededQuery, params);
          if (!needed) {
            setAvailable(false);
            setRestored(true);
            return;
          }
          const legacy = await client.fetch<LegacyDeployment | null>(
            '*[_id == $legacyId && _type == "webhook_deploy"][0]{name, url, vercelToken, disableDeleteAction}',
            { legacyId: LEGACY_ID },
          );
          if (!legacy?.vercelToken || !legacy.url) {
            setMessage('The previous deployment settings are incomplete.');
            return;
          }

          // Validate the existing hook and token against the connected Vercel project.
          const hook = new URL(legacy.url);
          const prefix = '/v1/integrations/deploy/' + PROJECT_ID + '/';
          if (hook.origin !== 'https://api.vercel.com' || !hook.pathname.startsWith(prefix)) {
            setMessage('The previous deploy hook belongs to a different project.');
            return;
          }
          const response = await fetch(
            'https://api.vercel.com/v9/projects/' + PROJECT_ID + '?teamId=' + TEAM_ID,
            { headers: { Authorization: 'Bearer ' + legacy.vercelToken } },
          );
          if (!response.ok) {
            setMessage('Vercel could not verify the previous access token. Reconnect using Add Project.');
            return;
          }
          const project: VercelProject = await response.json();
          const hookId = hook.pathname.slice(prefix.length);
          const validHook = project.link?.deployHooks?.some(
            (entry) => entry.id === hookId && entry.ref === 'main',
          );
          if (project.id !== PROJECT_ID || !validHook) {
            setMessage('The previous deploy hook is no longer active on main. Reconnect using Add Project.');
            return;
          }

          // Dotted IDs keep these existing credentials private in the Sanity dataset.
          await client.createIfNotExists({
            _id: MIGRATED_ID,
            _type: 'vercel_deploy',
            name: legacy.name || 'Production',
            url: legacy.url,
            project: { id: project.id, name: project.name },
            team: { id: TEAM_ID },
            accessToken: legacy.vercelToken,
            disableDeleteAction: legacy.disableDeleteAction ?? false,
          });
          setAvailable(false);
          setRestored(true);
        } catch {
          setMessage('Unable to restore the previous deployment settings. Please try again.');
        } finally {
          setBusy(false);
        }
      }

      return (
        <div>
          {(available || message) && (
            <section style={{ padding: 16, borderBottom: '1px solid currentColor' }}>
              {available && (
                <>
                  <h2>Previous deployment settings found</h2>
                  <p>Restore the existing Vercel connection for publishing updates from Studio.</p>
                  <button type="button" disabled={busy} onClick={restore}>
                    {busy ? 'Restoring…' : 'Restore deployment connection'}
                  </button>
                </>
              )}
              {message && <p role="alert">{message}</p>}
            </section>
          )}
          <Deploy key={restored ? 'restored' : 'existing'} {...props} />
        </div>
      );
    },
  };
}
