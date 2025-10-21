/**
 * Form Schema Service
 * Provides form configuration schemas for dynamic form generation
 */

interface FormFieldOption {
  value: string;
  label: string;
}

interface FormFieldDependency {
  field: string;
  value: any;
}

interface FormField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'password' | 'number' | 'checkbox' | 'multiselect' | 'select';
  placeholder?: string;
  description?: string;
  required: boolean;
  default_value?: any;
  grid_column_span?: number;

  // Validation rules
  min_length?: number;
  max_length?: number;
  pattern?: string;
  min?: number;
  max?: number;

  // Dependencies
  depends_on?: FormFieldDependency;

  // Options for select/multiselect
  options?: FormFieldOption[];
}

interface FormSchema {
  entity_type: string;
  title: string;
  description?: string;
  fields: FormField[];
}

/**
 * Form schema definitions for all entities
 */
const FORM_SCHEMAS: Record<string, FormSchema> = {
  'application': {
    entity_type: 'application',
    title: 'Application',
    description: 'Streaming application configuration',
    fields: [
      {
        id: 'name',
        name: 'name',
        label: 'Application Name',
        type: 'text',
        placeholder: 'live-stream',
        description: 'Unique name for the application (e.g., live-stream, vod)',
        required: true,
        grid_column_span: 12,
        min_length: 1,
        max_length: 100,
        pattern: '^[a-zA-Z0-9_-]+$',
      },
      {
        id: 'description',
        name: 'description',
        label: 'Description',
        type: 'text',
        placeholder: 'Description of this application',
        description: 'Optional description for this application',
        required: false,
        grid_column_span: 12,
        max_length: 500,
      },
      {
        id: 'status',
        name: 'status',
        label: 'Status',
        type: 'select',
        description: 'Current application status',
        required: false,
        grid_column_span: 6,
        default_value: 'INACTIVE',
        options: [
          { value: 'ACTIVE', label: 'Active' },
          { value: 'INACTIVE', label: 'Inactive' },
          { value: 'ERROR', label: 'Error' },
        ],
      },
    ],
  },

  'global-settings': {
    entity_type: 'global-settings',
    title: 'Global Settings',
    description: 'Server-wide streaming configuration',
    fields: [
      {
        id: 'push_login',
        name: 'push_login',
        label: 'Push Login',
        type: 'text',
        placeholder: 'Enter push authentication username',
        description: 'Username for push authentication',
        required: false,
        grid_column_span: 6,
        max_length: 100,
      },
      {
        id: 'push_password',
        name: 'push_password',
        label: 'Push Password',
        type: 'password',
        placeholder: 'Enter push authentication password',
        description: 'Password for push authentication (encrypted)',
        required: false,
        grid_column_span: 6,
        max_length: 255,
      },
      {
        id: 'protocols',
        name: 'protocols',
        label: 'Streaming Protocols',
        type: 'multiselect',
        description: 'Select supported streaming protocols',
        required: false,
        grid_column_span: 12,
        default_value: [],
        options: [
          { value: 'HLS', label: 'HLS (HTTP Live Streaming)' },
          { value: 'MPEG-DASH', label: 'MPEG-DASH' },
          { value: 'RTMP', label: 'RTMP (Real-Time Messaging Protocol)' },
          { value: 'RTSP', label: 'RTSP (Real-Time Streaming Protocol)' },
          { value: 'SRT', label: 'SRT (Secure Reliable Transport)' },
        ],
      },
      {
        id: 'chunk_duration',
        name: 'chunk_duration',
        label: 'Chunk Duration (seconds)',
        type: 'number',
        placeholder: '4',
        description: 'Duration of each media chunk in seconds',
        required: true,
        grid_column_span: 4,
        default_value: 4,
        min: 1,
        max: 10,
      },
      {
        id: 'chunk_count',
        name: 'chunk_count',
        label: 'Chunk Count',
        type: 'number',
        placeholder: '3',
        description: 'Number of chunks to maintain in playlist',
        required: true,
        grid_column_span: 4,
        default_value: 3,
        min: 1,
        max: 10,
      },
      {
        id: 'dash_template',
        name: 'dash_template',
        label: 'DASH Template',
        type: 'select',
        description: 'Template type for MPEG-DASH manifests',
        required: true,
        grid_column_span: 4,
        default_value: 'time-based',
        options: [
          { value: 'time-based', label: 'Time-Based' },
          { value: 'number-based', label: 'Number-Based' },
        ],
      },
      {
        id: 'dvb_subtitles',
        name: 'dvb_subtitles',
        label: 'Enable DVB Subtitles',
        type: 'checkbox',
        description: 'Enable Digital Video Broadcasting subtitles',
        required: false,
        grid_column_span: 6,
        default_value: false,
      },
      {
        id: 'low_latency_hls',
        name: 'low_latency_hls',
        label: 'Low Latency HLS',
        type: 'checkbox',
        description: 'Enable Low-Latency HLS for reduced streaming delay',
        required: false,
        grid_column_span: 6,
        default_value: false,
      },
      {
        id: 'hls_part_duration',
        name: 'hls_part_duration',
        label: 'HLS Part Duration (ms)',
        type: 'number',
        placeholder: '200',
        description: 'Duration of each HLS part in milliseconds (for low-latency)',
        required: false,
        grid_column_span: 6,
        min: 100,
        max: 1000,
        depends_on: {
          field: 'low_latency_hls',
          value: true,
        },
      },
    ],
  },

  'interface': {
    entity_type: 'interface',
    title: 'Network Interface',
    description: 'Server network interface configuration',
    fields: [
      {
        id: 'name',
        name: 'name',
        label: 'Interface Name',
        type: 'text',
        placeholder: 'eth0, management, storage',
        description: 'Descriptive name for the interface',
        required: true,
        grid_column_span: 6,
        min_length: 1,
        max_length: 100,
      },
      {
        id: 'type',
        name: 'type',
        label: 'Interface Type',
        type: 'select',
        description: 'Purpose of this network interface',
        required: true,
        grid_column_span: 6,
        options: [
          { value: 'NETWORK', label: 'Network' },
          { value: 'MANAGEMENT', label: 'Management' },
          { value: 'STORAGE', label: 'Storage' },
        ],
      },
      {
        id: 'ip_address',
        name: 'ip_address',
        label: 'IP Address',
        type: 'text',
        placeholder: '192.168.1.100',
        description: 'IPv4 or IPv6 address',
        required: true,
        grid_column_span: 6,
        pattern: '^((25[0-5]|(2[0-4]|1\\d|[1-9]|)\\d)\\.?\\b){4}$|^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$',
      },
      {
        id: 'port',
        name: 'port',
        label: 'Port',
        type: 'number',
        placeholder: '8080',
        description: 'Network port number',
        required: true,
        grid_column_span: 3,
        min: 1,
        max: 65535,
      },
      {
        id: 'protocol',
        name: 'protocol',
        label: 'Protocol',
        type: 'select',
        description: 'Network protocol',
        required: true,
        grid_column_span: 3,
        default_value: 'TCP',
        options: [
          { value: 'TCP', label: 'TCP' },
          { value: 'UDP', label: 'UDP' },
          { value: 'HTTP', label: 'HTTP' },
          { value: 'HTTPS', label: 'HTTPS' },
        ],
      },
      {
        id: 'enabled',
        name: 'enabled',
        label: 'Enabled',
        type: 'checkbox',
        description: 'Activate this interface',
        required: false,
        grid_column_span: 6,
        default_value: true,
      },
      {
        id: 'description',
        name: 'description',
        label: 'Description',
        type: 'text',
        placeholder: 'Optional description',
        description: 'Additional notes about this interface',
        required: false,
        grid_column_span: 12,
        max_length: 500,
      },
    ],
  },

  'pull-rule': {
    entity_type: 'pull-rule',
    title: 'Pull Rule',
    description: 'Stream ingestion configuration',
    fields: [
      {
        id: 'name',
        name: 'name',
        label: 'Rule Name',
        type: 'text',
        placeholder: 'My Pull Rule',
        description: 'Descriptive name for this pull rule',
        required: true,
        grid_column_span: 12,
        min_length: 1,
        max_length: 100,
      },
      {
        id: 'source_url',
        name: 'source_url',
        label: 'Source URL',
        type: 'text',
        placeholder: 'rtmp://source.example.com/live/stream',
        description: 'Source stream URL to pull from',
        required: true,
        grid_column_span: 12,
        pattern: '^(rtmp|rtmps|rtsp|http|https|srt)://.+',
      },
      {
        id: 'protocols',
        name: 'protocols',
        label: 'Protocols',
        type: 'multiselect',
        description: 'Select protocols to use for pulling',
        required: false,
        grid_column_span: 8,
        default_value: [],
        options: [
          { value: 'RTMP', label: 'RTMP' },
          { value: 'RTSP', label: 'RTSP' },
          { value: 'SRT', label: 'SRT' },
          { value: 'HLS', label: 'HLS' },
        ],
      },
      {
        id: 'priority',
        name: 'priority',
        label: 'Priority',
        type: 'number',
        placeholder: '1',
        description: 'Rule execution priority (higher = first)',
        required: true,
        grid_column_span: 4,
        default_value: 1,
        min: 1,
        max: 100,
      },
      {
        id: 'enabled',
        name: 'enabled',
        label: 'Enabled',
        type: 'checkbox',
        description: 'Activate this pull rule',
        required: false,
        grid_column_span: 12,
        default_value: true,
      },
    ],
  },

  'republish-rule': {
    entity_type: 'republish-rule',
    title: 'Republish Rule',
    description: 'Stream republishing configuration',
    fields: [
      {
        id: 'name',
        name: 'name',
        label: 'Rule Name',
        type: 'text',
        placeholder: 'My Republish Rule',
        description: 'Descriptive name for this republish rule',
        required: true,
        grid_column_span: 12,
        min_length: 1,
        max_length: 100,
      },
      {
        id: 'source_stream',
        name: 'source_stream',
        label: 'Source Stream',
        type: 'text',
        placeholder: 'stream-name',
        description: 'Name of the source stream to republish',
        required: true,
        grid_column_span: 6,
        min_length: 1,
        max_length: 100,
      },
      {
        id: 'destination_url',
        name: 'destination_url',
        label: 'Destination URL',
        type: 'text',
        placeholder: 'rtmp://destination.example.com/live/stream',
        description: 'Destination URL to republish to',
        required: true,
        grid_column_span: 12,
        pattern: '^(rtmp|rtmps|rtsp|http|https|srt)://.+',
      },
      {
        id: 'protocol',
        name: 'protocol',
        label: 'Protocol',
        type: 'select',
        description: 'Protocol to use for republishing',
        required: true,
        grid_column_span: 6,
        default_value: 'RTMP',
        options: [
          { value: 'RTMP', label: 'RTMP' },
          { value: 'RTSP', label: 'RTSP' },
          { value: 'SRT', label: 'SRT' },
          { value: 'HLS', label: 'HLS' },
          { value: 'MPEG-DASH', label: 'MPEG-DASH' },
        ],
      },
      {
        id: 'enabled',
        name: 'enabled',
        label: 'Enabled',
        type: 'checkbox',
        description: 'Activate this republish rule',
        required: false,
        grid_column_span: 12,
        default_value: true,
      },
    ],
  },

  'dvr-rule': {
    entity_type: 'dvr-rule',
    title: 'DVR Rule',
    description: 'Digital Video Recording configuration',
    fields: [
      {
        id: 'name',
        name: 'name',
        label: 'Rule Name',
        type: 'text',
        placeholder: 'My DVR Rule',
        description: 'Descriptive name for this DVR rule',
        required: true,
        grid_column_span: 12,
        min_length: 1,
        max_length: 100,
      },
      {
        id: 'stream_name',
        name: 'stream_name',
        label: 'Stream Name',
        type: 'text',
        placeholder: 'stream-name',
        description: 'Name of the stream to record',
        required: true,
        grid_column_span: 6,
        min_length: 1,
        max_length: 100,
      },
      {
        id: 'storage_path',
        name: 'storage_path',
        label: 'Storage Path',
        type: 'text',
        placeholder: '/var/media/dvr/',
        description: 'File system path for storing recordings',
        required: true,
        grid_column_span: 12,
        min_length: 1,
        max_length: 500,
      },
      {
        id: 'retention_hours',
        name: 'retention_hours',
        label: 'Retention (hours)',
        type: 'number',
        placeholder: '168',
        description: 'How long to keep recordings (default: 7 days)',
        required: true,
        grid_column_span: 6,
        default_value: 168,
        min: 1,
        max: 8760,
      },
      {
        id: 'segment_duration',
        name: 'segment_duration',
        label: 'Segment Duration (seconds)',
        type: 'number',
        placeholder: '3600',
        description: 'Duration of each recording segment (default: 1 hour)',
        required: true,
        grid_column_span: 6,
        default_value: 3600,
        min: 60,
        max: 86400,
      },
      {
        id: 'enabled',
        name: 'enabled',
        label: 'Enabled',
        type: 'checkbox',
        description: 'Activate this DVR rule',
        required: false,
        grid_column_span: 12,
        default_value: true,
      },
    ],
  },
};

/**
 * Get form schema by entity type
 * @param entityType - Entity type identifier
 * @returns Form schema or null if not found
 */
export function getFormSchema(entityType: string): FormSchema | null {
  return FORM_SCHEMAS[entityType] || null;
}

/**
 * Get all available form schemas
 * @returns All form schemas
 */
export function getAllFormSchemas(): FormSchema[] {
  return Object.values(FORM_SCHEMAS);
}

/**
 * Check if entity type has a form schema
 * @param entityType - Entity type to check
 * @returns true if schema exists
 */
export function hasFormSchema(entityType: string): boolean {
  return entityType in FORM_SCHEMAS;
}
