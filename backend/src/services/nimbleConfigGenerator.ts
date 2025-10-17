import prisma from '../config/database';
import {
  NimbleRulesConfig,
  NimbleApp,
  NimbleABRSetting,
  NimbleAppRoute,
  ConfigValidationResult,
} from '../shared/types/nimble';
import { StreamType } from '../shared/types';

/**
 * Nimble Configuration Generator
 * Converts database models (Applications, Streams, Routes) into Nimble rules.conf JSON format
 */
export class NimbleConfigGenerator {
  /**
   * Generate complete rules.conf from database for a specific server
   * @param serverId Server UUID
   * @returns Complete Nimble rules.conf configuration
   */
  async generateRulesConf(serverId: string): Promise<NimbleRulesConfig> {
    // Fetch all applications for this server with related data
    const applications = await prisma.application.findMany({
      where: { serverId },
      include: {
        streams: {
          include: {
            routes: true,
            publishingCredentials: true,
            ingestConfiguration: true,
          },
        },
      },
    });

    // Build RTMP configuration with all applications
    const apps: NimbleApp[] = [];

    for (const app of applications) {
      const nimbleApp = await this.convertApplicationToNimbleApp(app);
      apps.push(nimbleApp);
    }

    // Construct complete rules.conf structure
    const config: NimbleRulesConfig = {
      RTMP: {
        interfaces: ['0.0.0.0:1935'], // Default RTMP interface
        duration: 5, // HLS segment duration in seconds
        chunk_count: 4, // Number of segments in playlist
        protocols: ['HLS', 'RTMP', 'DASH', 'SLDP'], // Supported protocols
        apps: apps,
      },
    };

    return config;
  }

  /**
   * Convert Application model to Nimble app configuration
   * @param app Application with streams and routes
   * @returns Nimble app configuration
   */
  private async convertApplicationToNimbleApp(app: any): Promise<NimbleApp> {
    const nimbleApp: NimbleApp = {
      app_name: app.name,
      protocols: ['HLS', 'RTMP', 'DASH'], // Enable all protocols by default
    };

    // Add routes (pull/push configurations) if streams have routes
    if (app.streams.length > 0) {
      const routes: NimbleAppRoute[] = [];

      for (const stream of app.streams) {
        for (const route of stream.routes) {
          // Only include routes with mode and sourceUrl
          if (route.mode && route.sourceUrl) {
            routes.push({
              mode: route.mode.toLowerCase() as 'pull' | 'push',
              url: route.sourceUrl,
              stream: stream.name,
            });
          }
        }
      }

      if (routes.length > 0) {
        nimbleApp.routes = routes;
      }
    }

    // Auto-detect and generate ABR settings
    const abrSettings = this.generateABRSettings(app.name, app.streams);
    if (abrSettings.length > 0) {
      nimbleApp.abr_settings = abrSettings;
    }

    return nimbleApp;
  }

  /**
   * Auto-detect multi-bitrate streams and generate ABR ladder configuration
   * Detects streams with naming patterns like: stream_1080p, stream_720p, stream_480p
   * @param appName Application name
   * @param streams Array of streams
   * @returns Array of ABR settings
   */
  private generateABRSettings(appName: string, streams: any[]): NimbleABRSetting[] {
    // Only process PUBLISH type streams for ABR
    const publishStreams = streams.filter(s => s.type === StreamType.PUBLISH);

    if (publishStreams.length === 0) {
      return [];
    }

    // Group streams by base name (remove quality suffix)
    const streamGroups = new Map<string, any[]>();

    for (const stream of publishStreams) {
      // Extract base name by removing common quality suffixes
      const baseName = stream.name.replace(/[_-](1080p|720p|480p|360p|240p|high|medium|low)$/i, '');

      if (!streamGroups.has(baseName)) {
        streamGroups.set(baseName, []);
      }

      streamGroups.get(baseName)!.push(stream);
    }

    const abrSettings: NimbleABRSetting[] = [];

    // Create ABR setting for each group with multiple variants
    for (const [baseName, variants] of streamGroups.entries()) {
      if (variants.length > 1) {
        // Sort variants by name to ensure consistent ordering
        variants.sort((a, b) => {
          // Extract quality indicator for sorting (higher quality first)
          const getQuality = (name: string): number => {
            if (name.includes('1080p') || name.includes('high')) return 4;
            if (name.includes('720p') || name.includes('medium')) return 3;
            if (name.includes('480p')) return 2;
            if (name.includes('360p') || name.includes('low')) return 1;
            if (name.includes('240p')) return 0;
            return 999; // Unknown quality, put at end
          };

          return getQuality(b.name) - getQuality(a.name);
        });

        abrSettings.push({
          abr_app: appName,
          abr_stream: baseName, // Master stream name
          streams: variants.map(v => ({
            app: appName,
            stream: v.name,
          })),
        });
      }
    }

    return abrSettings;
  }

  /**
   * Validate rules.conf structure for correctness
   * @param config Nimble rules configuration
   * @returns Validation result with errors and warnings
   */
  validateConfig(config: NimbleRulesConfig): ConfigValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate RTMP configuration exists
    if (!config.RTMP) {
      errors.push('RTMP configuration is required');
      return { valid: false, errors, warnings };
    }

    // Validate interfaces
    if (!config.RTMP.interfaces || config.RTMP.interfaces.length === 0) {
      errors.push('At least one RTMP interface is required');
    } else {
      // Validate interface format
      for (const iface of config.RTMP.interfaces) {
        if (!iface.match(/^[\w.-]+:\d+$/)) {
          errors.push(`Invalid interface format: ${iface}. Expected format: host:port`);
        }
      }
    }

    // Validate protocols
    if (!config.RTMP.protocols || config.RTMP.protocols.length === 0) {
      warnings.push('No protocols specified, streams may not be accessible');
    }

    // Validate apps
    if (!config.RTMP.apps || config.RTMP.apps.length === 0) {
      warnings.push('No applications configured');
      return { valid: errors.length === 0, errors, warnings };
    }

    // Validate each application
    for (const app of config.RTMP.apps) {
      // Validate app name
      if (!app.app_name || app.app_name.trim() === '') {
        errors.push('Application name is required and cannot be empty');
      } else if (app.app_name.includes('/') || app.app_name.includes('\\')) {
        errors.push(`Invalid application name: ${app.app_name}. Cannot contain slashes`);
      }

      // Validate ABR settings
      if (app.abr_settings) {
        for (const abr of app.abr_settings) {
          if (!abr.abr_stream) {
            errors.push(`ABR setting in app ${app.app_name} missing abr_stream`);
          }

          if (!abr.streams || abr.streams.length < 2) {
            warnings.push(
              `ABR setting for ${abr.abr_stream} has less than 2 variants. ABR requires multiple bitrates.`
            );
          }

          // Validate each stream in ABR
          for (const stream of abr.streams || []) {
            if (!stream.app || !stream.stream) {
              errors.push(`ABR stream in ${abr.abr_stream} missing app or stream name`);
            }
          }
        }
      }

      // Validate routes
      if (app.routes) {
        for (const route of app.routes) {
          if (!route.url) {
            errors.push(`Route in app ${app.app_name} missing URL`);
          } else {
            // Validate URL format
            const urlPattern = /^(rtmp|rtmps|http|https|rtsp|srt):\/\/.+/i;
            if (!urlPattern.test(route.url)) {
              warnings.push(
                `Route URL may be invalid: ${route.url}. Expected protocol://...`
              );
            }
          }

          if (!['pull', 'push'].includes(route.mode)) {
            errors.push(`Invalid route mode: ${route.mode}. Must be 'pull' or 'push'`);
          }

          if (!route.stream) {
            warnings.push(`Route in app ${app.app_name} missing stream name`);
          }
        }
      }

      // Check for ingest configuration
      if (app.ingest && app.ingest.length > 0) {
        for (const ingest of app.ingest) {
          if (!ingest.url) {
            errors.push(`Ingest configuration in app ${app.app_name} missing URL`);
          }
        }
      }
    }

    // Check for duplicate application names
    const appNames = config.RTMP.apps.map(a => a.app_name);
    const duplicates = appNames.filter((name, index) => appNames.indexOf(name) !== index);
    if (duplicates.length > 0) {
      errors.push(`Duplicate application names found: ${duplicates.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Serialize configuration to JSON string with formatting
   * @param config Nimble rules configuration
   * @returns Formatted JSON string
   */
  serializeConfig(config: NimbleRulesConfig): string {
    return JSON.stringify(config, null, 2);
  }

  /**
   * Parse JSON string to configuration object
   * @param json JSON string
   * @returns Parsed configuration
   */
  deserializeConfig(json: string): NimbleRulesConfig {
    try {
      return JSON.parse(json);
    } catch (error) {
      throw new Error(`Invalid JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate minimal valid configuration for testing
   * @param appName Application name
   * @returns Minimal valid configuration
   */
  generateMinimalConfig(appName: string): NimbleRulesConfig {
    return {
      RTMP: {
        interfaces: ['0.0.0.0:1935'],
        protocols: ['HLS', 'RTMP'],
        apps: [
          {
            app_name: appName,
            protocols: ['HLS', 'RTMP'],
          },
        ],
      },
    };
  }
}

// Export singleton instance
export const nimbleConfigGenerator = new NimbleConfigGenerator();
