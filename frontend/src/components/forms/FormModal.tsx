import { Dialog, DialogTitle, DialogContent, CircularProgress, Box } from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

/**
 * FormModal Component
 * Modal wrapper for create/edit operations with URL-based state management
 * Opens based on URL search params (?modal=create or ?modal=edit&id=123)
 */

interface FormModalProps {
  entityType: string;
  onSubmit: (data: any) => Promise<void>;
  fetchEntity?: (id: string) => Promise<any>;
  children: (defaultValues?: any) => React.ReactNode;
  title?: string;
}

export function FormModal({ entityType, onSubmit, fetchEntity, children, title }: FormModalProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const modalType = searchParams.get('modal');
  const entityId = searchParams.get('id');

  const open = modalType === 'create' || modalType === 'edit';

  const handleClose = () => {
    setSearchParams({});
  };

  const handleSubmit = async (data: any) => {
    await onSubmit(data);
    handleClose();
  };

  // Fetch entity data for edit mode
  const { data: defaultValues, isLoading } = useQuery({
    queryKey: [entityType, entityId],
    queryFn: () => fetchEntity!(entityId!),
    enabled: modalType === 'edit' && !!entityId && !!fetchEntity,
  });

  const modalTitle = title || (modalType === 'create' ? `Create ${entityType}` : `Edit ${entityType}`);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>{modalTitle}</DialogTitle>
      <DialogContent>
        {modalType === 'edit' && isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : (
          children(defaultValues)
        )}
      </DialogContent>
    </Dialog>
  );
}
