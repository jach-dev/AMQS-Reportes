import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useNotificaciones } from '../contexto/NotificacionesContext';

// [Notificaciones] Vista - Campana del encabezado con el número de avisos sin leer.
export default function BotonNotificaciones({ navigation }) {
  const { noLeidas } = useNotificaciones();
  const etiqueta = noLeidas > 9 ? '9+' : String(noLeidas);

  return (
    <Pressable
      onPress={() => navigation.navigate('Notificaciones')}
      style={estilos.boton}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={
        noLeidas > 0 ? `Abrir notificaciones, ${noLeidas} sin leer` : 'Abrir notificaciones'
      }
    >
      <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
      {noLeidas > 0 ? (
        <View style={estilos.insignia}>
          <Text style={estilos.textoInsignia}>{etiqueta}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insignia: {
    position: 'absolute',
    top: 1,
    right: 0,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C62923',
    borderWidth: 1,
    borderColor: '#034B7D',
  },
  textoInsignia: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
