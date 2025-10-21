import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Grid, Button, CircularProgress, Box, Alert } from '@mui/material';
import { useDynamicSchema } from '../../hooks/useDynamicSchema';
import { DynamicFormField } from './DynamicFormField';
import { buildZodSchemaFromConfig } from '../../utils/zodHelpers';
import type { FormSubmitData } from '../../types/forms';

/**
 * DynamicForm Component
 * Renders a complete form based on a schema fetched from the backend
 * Includes automatic Zod validation and submit handling
 */

interface DynamicFormProps {
  entityType: string;
  defaultValues?: Record<string, any>;
  onSubmit: (data: FormSubmitData) => Promise<void>;
  submitLabel?: string;
  onCancel?: () => void;
}

export function DynamicForm({
  entityType,
  defaultValues,
  onSubmit,
  submitLabel = 'Submit',
  onCancel,
}: DynamicFormProps) {
  const { data: schema, isLoading, error } = useDynamicSchema(entityType);

  // Build Zod schema from form configuration
  const zodSchema = useMemo(() => {
    if (!schema) return null;
    return buildZodSchemaFromConfig(schema);
  }, [schema]);

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodSchema ? zodResolver(zodSchema) : undefined,
    defaultValues: defaultValues || {},
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        Failed to load form schema: {error.message}
      </Alert>
    );
  }

  if (!schema) {
    return (
      <Alert severity="warning" sx={{ m: 2 }}>
        Schema not found for entity type: {entityType}
      </Alert>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Grid container spacing={2}>
        {schema.fields.map((field) => (
          <Grid item xs={12} md={field.grid_column_span || 12} key={field.id}>
            <DynamicFormField
              field={field}
              register={register}
              watch={watch}
              control={control}
              errors={errors}
            />
          </Grid>
        ))}
      </Grid>
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
        {onCancel && (
          <Button onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : submitLabel}
        </Button>
      </Box>
    </Box>
  );
}
