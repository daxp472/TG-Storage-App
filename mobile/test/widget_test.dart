import 'package:flutter_test/flutter_test.dart';

import 'package:mobile/main.dart';
import 'package:mobile/providers/auth_provider.dart';

void main() {
  testWidgets('renders the login screen', (WidgetTester tester) async {
    final authProvider = AuthProvider();

    await tester.pumpWidget(MyApp(authProvider: authProvider));
    await tester.pumpAndSettle();

    expect(find.text('Telegram Vault'), findsWidgets);
    expect(find.text('Login'), findsOneWidget);
  });
}
