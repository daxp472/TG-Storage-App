import 'package:flutter/material.dart';

class AppBottomNav extends StatelessWidget {
  final int currentIndex;
  final ValueChanged<int> onTap;

  const AppBottomNav({super.key, required this.currentIndex, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return NavigationBar(
      selectedIndex: currentIndex,
      onDestinationSelected: onTap,
      backgroundColor: const Color(0xFF0F172A),
      indicatorColor: const Color(0xFF2563EB).withValues(alpha: 0.18),
      destinations: const [
        NavigationDestination(icon: Icon(Icons.home_rounded), label: 'Home'),
        NavigationDestination(icon: Icon(Icons.cloud_upload_rounded), label: 'Upload'),
        NavigationDestination(icon: Icon(Icons.search_rounded), label: 'Search'),
      ],
    );
  }
}
