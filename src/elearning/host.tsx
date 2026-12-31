import {
  createContext,
  useCallback,
  useContext,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { Link, useNavigate, type NavigateOptions, type To } from 'react-router-dom';
import { normaliseElearnPath } from './hostUtils';

const ElearnHostContext = createContext(false);

export const ElearnHostProvider = ({
  isElearnHost,
  children,
}: {
  isElearnHost: boolean;
  children: ReactNode;
}) => (
  <ElearnHostContext.Provider value={isElearnHost}>{children}</ElearnHostContext.Provider>
);

export const useIsElearnHost = () => useContext(ElearnHostContext);

type LinkProps = ComponentProps<typeof Link>;

const normaliseTo = (to: To, isElearnHost: boolean): To => {
  if (!isElearnHost) return to;
  if (typeof to === 'string') return normaliseElearnPath(to);
  if (to && typeof to === 'object' && typeof (to as { pathname?: unknown }).pathname === 'string') {
    return { ...to, pathname: normaliseElearnPath((to as { pathname: string }).pathname) };
  }
  return to;
};

/**
 * Link wrapper used across the Elearning app. On the subdomain it drops the
 * legacy /elearning prefix from internal links so URLs stay clean
 * (elearning.learnwithuncletee.org/study instead of /elearning/study).
 */
export const ElearnLink = ({ to, ...rest }: LinkProps) => {
  const isElearnHost = useIsElearnHost();
  return <Link to={normaliseTo(to, isElearnHost)} {...rest} />;
};

/** useNavigate equivalent matching ElearnLink's subdomain path normalisation. */
export const useElearnNavigate = () => {
  const navigate = useNavigate();
  const isElearnHost = useIsElearnHost();
  return useCallback(
    (to: To, options?: NavigateOptions) => navigate(normaliseTo(to, isElearnHost), options),
    [navigate, isElearnHost],
  );
};
