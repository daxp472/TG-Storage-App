import 'package:flutter/foundation.dart';

import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService.instance;

  String? _token;
  String? get token => _token;

  String? _userId;
  String? _userName;
  String? _userEmail;
  String? _userRole;
  String? _groupId;
  String? _groupName;

  String? get userId => _userId;
  String? get userName => _userName;
  String? get userEmail => _userEmail;
  String? get userRole => _userRole;
  String? get groupId => _groupId;
  String? get groupName => _groupName;

  bool get isLoggedIn => _token != null && _token!.isNotEmpty;
  bool get isAdmin => _userRole == 'admin';

  Future<void> init() async {
    _token = await _apiService.readToken();
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final response = await _apiService.login(email, password);
    
    _token = response['token'] ?? '';
    if (_token!.isEmpty) {
      throw Exception('Login failed: No token returned');
    }

    // Extract user info from response
    final user = response['user'] as Map<String, dynamic>?;
    if (user != null) {
      _userId = user['_id'] ?? '';
      _userName = user['name'] ?? 'User';
      _userEmail = user['email'] ?? '';
      _userRole = user['role'] ?? 'member';
      _groupId = user['group_id'];
      _groupName = user['group_name'];
    }

    await _apiService.writeToken(_token);
    notifyListeners();
  }

  Future<void> logout() async {
    _token = null;
    _userId = null;
    _userName = null;
    _userEmail = null;
    _userRole = null;
    _groupId = null;
    _groupName = null;
    await _apiService.writeToken(null);
    notifyListeners();
  }
}
