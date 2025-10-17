import { Client, ConnectConfig } from 'ssh2';
import * as fs from 'fs/promises';
import { SSHConnectionConfig, SSHOperationResult } from '../shared/types/nimble';

/**
 * SSH Service for managing remote Nimble Streamer configuration files
 * Handles secure file transfer and command execution via SSH
 */
export class SSHService {
  private config: SSHConnectionConfig;

  constructor(config: SSHConnectionConfig) {
    this.config = config;
  }

  /**
   * Create SSH connection with private key authentication
   */
  private async connect(): Promise<Client> {
    const privateKey = await fs.readFile(this.config.privateKey, 'utf8');

    const conn = new Client();

    return new Promise((resolve, reject) => {
      conn
        .on('ready', () => resolve(conn))
        .on('error', (err) => reject(err))
        .connect({
          host: this.config.host,
          port: this.config.port,
          username: this.config.username,
          privateKey: privateKey,
          readyTimeout: 10000,
        } as ConnectConfig);
    });
  }

  /**
   * Execute command on remote server
   * @param command Shell command to execute
   * @returns Operation result with stdout/stderr
   */
  async executeCommand(command: string): Promise<SSHOperationResult> {
    let conn: Client | null = null;

    try {
      conn = await this.connect();

      return await new Promise((resolve, reject) => {
        conn!.exec(command, (err, stream) => {
          if (err) {
            return reject(err);
          }

          let stdout = '';
          let stderr = '';

          stream
            .on('close', (code: number) => {
              if (code === 0) {
                resolve({ success: true, output: stdout });
              } else {
                resolve({
                  success: false,
                  error: stderr || `Command exited with code: ${code}`
                });
              }
            })
            .on('data', (data: Buffer) => {
              stdout += data.toString();
            })
            .stderr.on('data', (data: Buffer) => {
              stderr += data.toString();
            });
        });
      });
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown SSH error',
      };
    } finally {
      if (conn) {
        conn.end();
      }
    }
  }

  /**
   * Read file from remote server
   * @param remotePath Absolute path to file on remote server
   * @returns File contents or error
   */
  async readFile(remotePath: string): Promise<SSHOperationResult> {
    const result = await this.executeCommand(`cat "${remotePath}"`);
    return result;
  }

  /**
   * Write file to remote server using SFTP
   * @param remotePath Absolute path where file will be written
   * @param content File content as string
   * @returns Operation result
   */
  async writeFile(remotePath: string, content: string): Promise<SSHOperationResult> {
    let conn: Client | null = null;

    try {
      conn = await this.connect();

      return await new Promise((resolve, reject) => {
        conn!.sftp((err, sftp) => {
          if (err) {
            return reject(err);
          }

          const writeStream = sftp.createWriteStream(remotePath);

          writeStream.on('close', () => {
            resolve({
              success: true,
              output: `File written successfully to ${remotePath}`
            });
          });

          writeStream.on('error', (error: Error) => {
            resolve({
              success: false,
              error: `Failed to write file: ${error.message}`
            });
          });

          writeStream.write(content);
          writeStream.end();
        });
      });
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown SSH error',
      };
    } finally {
      if (conn) {
        conn.end();
      }
    }
  }

  /**
   * Create backup of file on remote server
   * @param filePath Path to file to backup
   * @returns Backup file path or error
   */
  async backupFile(filePath: string): Promise<SSHOperationResult> {
    const timestamp = Date.now();
    const backupPath = `${filePath}.backup.${timestamp}`;

    const result = await this.executeCommand(`cp "${filePath}" "${backupPath}"`);

    if (result.success) {
      return {
        success: true,
        output: backupPath,
      };
    }

    return result;
  }

  /**
   * Restore file from backup
   * @param backupPath Path to backup file
   * @param targetPath Path where file should be restored
   * @returns Operation result
   */
  async restoreFile(backupPath: string, targetPath: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`cp "${backupPath}" "${targetPath}"`);
  }

  /**
   * Check if file exists on remote server
   * @param filePath Path to check
   * @returns true if file exists, false otherwise
   */
  async fileExists(filePath: string): Promise<boolean> {
    const result = await this.executeCommand(`test -f "${filePath}" && echo "exists"`);
    return result.success && result.output?.trim() === 'exists';
  }

  /**
   * Get file permissions (numeric format)
   * @param filePath Path to file
   * @returns Permission string (e.g., "644") or error
   */
  async getFilePermissions(filePath: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`stat -c "%a" "${filePath}"`);
  }

  /**
   * Set file permissions
   * @param filePath Path to file
   * @param permissions Numeric permissions (e.g., "644", "755")
   * @returns Operation result
   */
  async setFilePermissions(filePath: string, permissions: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`chmod ${permissions} "${filePath}"`);
  }

  /**
   * Get file modification time
   * @param filePath Path to file
   * @returns Timestamp or error
   */
  async getFileModTime(filePath: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`stat -c "%Y" "${filePath}"`);
  }

  /**
   * Create directory on remote server
   * @param dirPath Path to directory
   * @param recursive Create parent directories if needed
   * @returns Operation result
   */
  async createDirectory(dirPath: string, recursive: boolean = true): Promise<SSHOperationResult> {
    const flag = recursive ? '-p' : '';
    return await this.executeCommand(`mkdir ${flag} "${dirPath}"`);
  }

  /**
   * List files in directory
   * @param dirPath Path to directory
   * @returns List of files or error
   */
  async listDirectory(dirPath: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`ls -la "${dirPath}"`);
  }

  /**
   * Test SSH connection
   * @returns true if connection succeeds, false otherwise
   */
  async testConnection(): Promise<boolean> {
    try {
      const conn = await this.connect();
      conn.end();
      return true;
    } catch (error) {
      console.error('SSH connection test failed:', error);
      return false;
    }
  }
}

/**
 * Factory function to create SSH service for a specific server
 * Uses environment variables for configuration
 * @param serverId Server ID (currently not used, but allows per-server config in future)
 * @returns Configured SSHService instance
 */
export function createSSHService(serverId: string): SSHService {
  const config: SSHConnectionConfig = {
    host: process.env.NIMBLE_SSH_HOST || 'localhost',
    port: parseInt(process.env.NIMBLE_SSH_PORT || '22'),
    username: process.env.NIMBLE_SSH_USER || 'nimble-manager',
    privateKey: process.env.NIMBLE_SSH_KEY_PATH || '/root/.ssh/nimble_ed25519',
  };

  // TODO: In production, fetch server-specific SSH config from database
  // For now, uses global environment variables

  return new SSHService(config);
}
