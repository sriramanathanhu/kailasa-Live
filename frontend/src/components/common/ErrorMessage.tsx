import { Alert, AlertTitle } from '@mui/material';

/**
 * ErrorMessage Component
 * Displays error messages
 */

interface ErrorMessageProps {
  title?: string;
  message: string;
}

export function ErrorMessage({ title = 'Error', message }: ErrorMessageProps) {
  return (
    <Alert severity="error">
      <AlertTitle>{title}</AlertTitle>
      {message}
    </Alert>
  );
}
