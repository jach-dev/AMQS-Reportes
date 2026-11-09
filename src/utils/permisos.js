import { Alert, Linking, Platform } from 'react-native';

// [Permisos] Abre los ajustes del sistema para habilitar un permiso bloqueado.
export function abrirAjustesApp() {
  if (Platform.OS === 'web') return;
  Linking.openSettings().catch((error) => {
    if (__DEV__) console.warn('No se pudieron abrir los ajustes del dispositivo:', error);
  });
}

// [Permisos] Informa el rechazo sin insistir; solo ofrece ajustes si el sistema ya no volverá a preguntar.
export function avisarPermisoDenegado(accion, canAskAgain) {
  if (canAskAgain === false) {
    Alert.alert(
      'Permiso bloqueado',
      `El permiso para ${accion} está bloqueado. Actívalo en los ajustes del dispositivo para continuar.`,
      [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: abrirAjustesApp },
      ],
    );
    return;
  }

  Alert.alert(
    'Permiso no otorgado',
    `No se otorgó el permiso para ${accion}. Puedes intentarlo de nuevo cuando quieras.`,
    [{ text: 'Entendido' }],
  );
}
