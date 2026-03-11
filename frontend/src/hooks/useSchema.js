import { useState, useEffect } from 'react';
import { getSchema } from '../services/api';

export function useSchema() {
  const [schema, setSchema] = useState(null);
  const [tables, setTables] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSchema = async () => {
      try {
        setIsLoading(true);
        const data = await getSchema();
        setSchema(data);
        setTables(Object.keys(data.tables || {}));
        setError(null);
      } catch (err) {
        console.error('Failed to fetch schema:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSchema();
  }, []);

  const refreshSchema = async () => {
    try {
      setIsLoading(true);
      const data = await getSchema();
      setSchema(data);
      setTables(Object.keys(data.tables || {}));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    schema,
    tables,
    isLoading,
    error,
    refreshSchema,
  };
}
